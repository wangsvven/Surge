/*
  ============================================================
  考试宝 / Anki 内部授权安全验证 PoC v6
  仅限本公司产品的授权安全自测；仅用测试账号；禁止外传。
  目标：验证客户端显示层与服务端鉴权层是否分离。

  平台：Surge / Quantumult X / Loon
  运行约束：$request、$response、$done 由代理注入。
  ============================================================
*/

const SCRIPT_VERSION = "v6";
const DEBUG_TAG = true;
const CLIENT_OVERRIDES_ENABLED = true;
const TEST_EXPIRATION = "2099-09-09 09:09:09";
const LARGE_LIMIT = "99999";
const MAX_TRAVERSAL_DEPTH = 16;
const ALLOWED_HOSTS = [
    "ksbapi.jxedt.com",
    "ge-api.jxedt.com",
    "userapi.ksedt.com"
];

const requestUrl = typeof $request !== "undefined" && $request
    ? String($request.url || "")
    : "";
const responseBody = typeof $response !== "undefined" && $response
    ? $response.body
    : "";

let completed = false;
let changeCount = 0;
let matchedBranch = "未命中";

function hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
}

function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getHost(url) {
    const match = String(url).match(/^[a-z][a-z0-9+.-]*:\/\/([^/?#]+)/i);
    if (!match) return "";
    return match[1].toLowerCase().replace(/:\d+$/, "");
}

function getPath(url) {
    const match = String(url).match(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]+([^?#]*)/i);
    return match ? match[1] || "/" : "";
}

function isAllowedHost(host) {
    return ALLOWED_HOSTS.indexOf(host) !== -1;
}

function isExactPath(pathname, expectedPath) {
    return pathname === expectedPath
        || pathname.indexOf(expectedPath + "/") === 0;
}

function isUserInfoPath(pathname) {
    return /^\/user\/userInfo\/(get|getExtra|isJxtUser)(?:\/|$)/.test(pathname);
}

function isCommonConfigPath(pathname) {
    return isExactPath(pathname, "/help/common/getConfig");
}

function isCommonSwitchPath(pathname) {
    return isExactPath(pathname, "/help/commonSwitch/getConfig");
}

function isFreeAnalysisPath(pathname) {
    return /^\/user\/userSetting\/getFreeAnalysisNumber(?:\/|$)/.test(pathname);
}

function isSearchPath(pathname) {
    return /^\/search\/(getOcrStatus|ocr2|mixPaper)(?:\/|$)/.test(pathname);
}

function isPaperPath(pathname) {
    return /^\/paper\/(home|topErrors|list)(?:\/|$)/.test(pathname)
        || /^\/user\/paper\/list(?:\/|$)/.test(pathname)
        || /^\/kaoShi(?:\/|$)/.test(pathname)
        || isExactPath(pathname, "/mockExam/config");
}

function isCouponPath(pathname) {
    return /^\/(?:coupon|user\/coupon)\/(getExpireInfo|receiveTips)(?:\/|$)/.test(pathname);
}

function isDocumentPath(pathname) {
    return /^\/document\/file(?:\/|$)/.test(pathname);
}

function isQuestionsPath(pathname) {
    return /^\/questions\/fetch(?:\/|$)/.test(pathname);
}

function isPassphrasePath(pathname) {
    return /^\/system\/setPassphrase(?:\/|$)/.test(pathname);
}

function isAdPath(pathname) {
    return /^\/(?:banner\/get|popupAd\/get|popup\/get)(?:\/|$)/.test(pathname);
}

function isTargetPath(pathname) {
    return isUserInfoPath(pathname)
        || isCommonConfigPath(pathname)
        || isCommonSwitchPath(pathname)
        || isFreeAnalysisPath(pathname)
        || isSearchPath(pathname)
        || isPaperPath(pathname)
        || isCouponPath(pathname)
        || isDocumentPath(pathname)
        || isQuestionsPath(pathname)
        || isPassphrasePath(pathname)
        || isAdPath(pathname);
}

function log(message) {
    try {
        console.log("[KSB-PoC " + SCRIPT_VERSION + "] " + message);
    } catch (error) {
    }
}

function finish(response) {
    if (completed) return;
    completed = true;
    try {
        if (typeof $done === "function") {
            $done(response || {});
        }
    } catch (error) {
    }
}

function debugAdd(root, message) {
    if (!DEBUG_TAG || !isObject(root)) return;
    const previous = typeof root._poc_debug === "string" ? root._poc_debug : "";
    root._poc_debug = previous ? previous + " | " + message : message;
}

function setIfPresent(object, key, value) {
    if (!isObject(object) || !hasOwn(object, key)) return;
    if (object[key] !== value) {
        object[key] = value;
        changeCount++;
    }
}

function setField(object, key, value) {
    if (!isObject(object)) return;
    if (object[key] !== value) {
        object[key] = value;
        changeCount++;
    }
}

function setBuyNumberToZero(node, depth) {
    if (!node || typeof node !== "object" || depth > MAX_TRAVERSAL_DEPTH) return;
    if (Array.isArray(node)) {
        node.forEach(function (entry) {
            setBuyNumberToZero(entry, depth + 1);
        });
        return;
    }
    Object.keys(node).forEach(function (key) {
        if (key === "buy_number") {
            setField(node, key, "0");
        } else {
            setBuyNumberToZero(node[key], depth + 1);
        }
    });
}

function rewriteEntitlementFields(node, depth) {
    if (!node || typeof node !== "object" || depth > MAX_TRAVERSAL_DEPTH) return;
    if (Array.isArray(node)) {
        node.forEach(function (entry) {
            rewriteEntitlementFields(entry, depth + 1);
        });
        return;
    }

    const valueMap = {
        price: "0",
        sell_way: "0",
        free_download_num: LARGE_LIMIT,
        is_buy: "1",
        have_downed: "1",
        is_expired: "0",
        exercise_vip: "1",
        need_password: "0",
        enable_download: "1",
        is_vip_paper: "1",
        forbid_search: "0",
        show_ad: "0",
        preview_num: LARGE_LIMIT,
        user_point: "100000",
        ptype: "0",
        extra_exam_number: LARGE_LIMIT,
        paid_kaoshi_tip: "已解锁",
        paid_paper_tip: "已解锁",
        expiration_time: TEST_EXPIRATION
    };

    Object.keys(node).forEach(function (key) {
        const value = node[key];
        if (value && typeof value === "object") {
            rewriteEntitlementFields(value, depth + 1);
            return;
        }
        if (hasOwn(valueMap, key)) {
            setIfPresent(node, key, valueMap[key]);
        }
    });
}

function rewriteUserInfo(data) {
    if (!isObject(data)) return;
    const looksLikeUserInfo = hasOwn(data, "uid")
        || hasOwn(data, "vip_type")
        || hasOwn(data, "user_type")
        || hasOwn(data, "vip_config");
    if (!looksLikeUserInfo) return;

    setField(data, "vip_type", "2");
    setField(data, "vip_level", "2");
    setField(data, "user_type", "2");
    setField(data, "vip_expiration_time", TEST_EXPIRATION);
    setField(data, "yst_vip_type", "2");
    setField(data, "yst_vip_expiration_time", TEST_EXPIRATION);
    setField(data, "expiration_time", TEST_EXPIRATION);
    setField(data, "free_ad_expiration_time", TEST_EXPIRATION);
    setField(data, "is_show_ad", "0");
    setField(data, "rest_exam_count", LARGE_LIMIT);
    setField(data, "phone_code_number", "9999");
    setField(data, "traffic_package", "9999999999");
    setField(data, "auto_analysis_package", LARGE_LIMIT);
    setField(data, "remove_error_limit", LARGE_LIMIT);
    setField(data, "extra_exam_number", LARGE_LIMIT);
    setField(data, "max_paper_limit", LARGE_LIMIT);
    setField(data, "export_system_paper_number", LARGE_LIMIT);
    setField(data, "kefu_import_paper_number", LARGE_LIMIT);
    setField(data, "smart_create_question", LARGE_LIMIT);
    setField(data, "system_error_recovery", LARGE_LIMIT);
    setField(data, "show_paper_cover", "10000");

    if (!Array.isArray(data.feature_vips) || data.feature_vips.length === 0) {
        data.feature_vips = [{
            id: "1",
            name: "内部安全测试VIP",
            expiration_time: TEST_EXPIRATION
        }];
        changeCount++;
    }

    if (isObject(data.vip_config)) {
        setField(data.vip_config, "alert_title", "尊贵高级VIP");
        setField(data.vip_config, "desc", "仅用于内部授权安全测试");
        Object.keys(data.vip_config).forEach(function (key) {
            if (key.indexOf("limit") !== -1) {
                setField(data.vip_config, key, "9999999");
            }
        });
    }
}

function rewriteCommonConfig(data) {
    if (!isObject(data)) return;
    if (isObject(data.rewarded_video)) {
        setIfPresent(data.rewarded_video, "ios_play_ad_new", "0");
        setIfPresent(data.rewarded_video, "slide_number", "0");
        setIfPresent(data.rewarded_video, "is_show", "0");
        setIfPresent(data.rewarded_video, "show", "0");
    }
    if (Array.isArray(data.voice_list)) {
        data.voice_list.forEach(function (voice) {
            setIfPresent(voice, "is_vip", "1");
        });
    }
    if (isObject(data.paid_kaoshi)) {
        setIfPresent(data.paid_kaoshi, "is_show", "0");
    }
}

function rewriteCommonSwitch(data) {
    if (!isObject(data)) return;
    setIfPresent(data, "ai_analysis", "1");
    setIfPresent(data, "recommend_tips", "1");
    setIfPresent(data, "ai_analysis_sse", "1");
}

function rewriteFreeAnalysis(data) {
    if (!isObject(data)) return;
    setField(data, "total", LARGE_LIMIT);
    setField(data, "used", "0");
}

function rewriteCoupon(data) {
    if (!isObject(data)) return;
    setIfPresent(data, "has_coupon", "1");
    setIfPresent(data, "amount", LARGE_LIMIT);
    setIfPresent(data, "expired_at", TEST_EXPIRATION);
    setIfPresent(data, "expire_at", TEST_EXPIRATION);
}

function rewriteDocument(data) {
    if (!isObject(data)) return;
    setField(data, "sell_way", "0");
    setField(data, "price", "0");
    setField(data, "status", "8");
    setField(data, "free_download_num", LARGE_LIMIT);
    setField(data, "have_downed", "1");
    setField(data, "is_buy", "1");
    setIfPresent(data, "is_expired", "0");
    const pages = Number(data.pages);
    if (isFinite(pages) && pages > 0) {
        setField(data, "preview_page", pages);
    }
}

function rewritePaper(data) {
    if (!isObject(data)) return;
    setField(data, "export_system_paper_number", LARGE_LIMIT);
    setField(data, "show_paper_cover", "10000");
    if (isObject(data.paper)) {
        setField(data.paper, "status", "1");
        setField(data.paper, "show_ad", "0");
        setField(data.paper, "enable_download", "1");
        setField(data.paper, "is_vip_paper", "1");
        setField(data.paper, "forbid_search", "0");
        setField(data.paper, "preview_num", LARGE_LIMIT);
    }
    if (isObject(data.kaoshi)) {
        setField(data.kaoshi, "status", "1");
        setField(data.kaoshi, "show_ad", "0");
        setField(data.kaoshi, "is_vip_paper", "1");
    }
    ["papers", "list", "rows", "items"].forEach(function (key) {
        if (!Array.isArray(data[key])) return;
        data[key].forEach(function (entry) {
            if (isObject(entry)) {
                setField(entry, "status", "8");
            }
        });
    });
}

function suppressAdFields(node, depth) {
    if (!node || typeof node !== "object" || depth > MAX_TRAVERSAL_DEPTH) return;
    if (Array.isArray(node)) {
        node.forEach(function (entry) {
            suppressAdFields(entry, depth + 1);
        });
        return;
    }
    ["is_show", "show", "is_show_ad", "show_ad", "ad_status", "enable", "enabled"].forEach(function (key) {
        setIfPresent(node, key, "0");
    });
    if (hasOwn(node, "status")) {
        setField(node, "status", "0");
    }
    Object.keys(node).forEach(function (key) {
        suppressAdFields(node[key], depth + 1);
    });
}

function rewritePassphrase(data) {
    if (!isObject(data)) return;
    setIfPresent(data, "expire_at", TEST_EXPIRATION);
}

function rewriteResponse(root, pathname) {
    const data = root.data;
    if (isUserInfoPath(pathname)) {
        matchedBranch = "用户信息";
        rewriteUserInfo(data);
    } else if (isCommonConfigPath(pathname)) {
        matchedBranch = "功能配置";
        rewriteCommonConfig(data);
    } else if (isCommonSwitchPath(pathname)) {
        matchedBranch = "功能开关";
        rewriteCommonSwitch(data);
    } else if (isFreeAnalysisPath(pathname)) {
        matchedBranch = "AI解析次数";
        rewriteFreeAnalysis(data);
    } else if (isSearchPath(pathname)) {
        matchedBranch = "搜题响应";
        if (pathname.indexOf("/search/getOcrStatus") === 0) {
            matchedBranch = "搜题额度";
        } else if (pathname.indexOf("/search/ocr2") === 0) {
            matchedBranch = "OCR 结果";
        }
        if (isObject(data) && pathname.indexOf("/search/getOcrStatus") === 0) {
            setIfPresent(data, "limit", LARGE_LIMIT);
            setIfPresent(data, "photo_search_status", "1");
        }
    } else if (isCouponPath(pathname)) {
        matchedBranch = "优惠券";
        rewriteCoupon(data);
    } else if (isDocumentPath(pathname)) {
        matchedBranch = "文档详情";
        rewriteDocument(data);
    } else if (isQuestionsPath(pathname)) {
        matchedBranch = "题目拉取";
    } else if (isPaperPath(pathname)) {
        matchedBranch = "试卷与考试";
        if (pathname.indexOf("/paper/topErrors") === 0) {
            matchedBranch = "错题本";
        } else if (pathname.indexOf("/mockExam/config") === 0) {
            matchedBranch = "模拟考试";
        }
        rewritePaper(data);
    } else if (isPassphrasePath(pathname)) {
        matchedBranch = "密保设置";
        rewritePassphrase(data);
    } else if (isAdPath(pathname)) {
        matchedBranch = "广告响应";
        suppressAdFields(data);
    }

    if (CLIENT_OVERRIDES_ENABLED && data !== null && typeof data === "object") {
        rewriteEntitlementFields(data, 0);
    }
    setBuyNumberToZero(root, 0);
    return root;
}

function parseBody() {
    if (typeof responseBody === "string") {
        if (!responseBody.trim()) return null;
        return JSON.parse(responseBody);
    }
    if (responseBody === null || typeof responseBody === "undefined") return null;
    return responseBody;
}

function main() {
    const host = getHost(requestUrl);
    const pathname = getPath(requestUrl);
    if (!isAllowedHost(host) || !isTargetPath(pathname)) {
        finish({});
        return;
    }

    let parsedBody;
    try {
        parsedBody = parseBody();
    } catch (error) {
        log("解析失败，原样放行: " + String(error));
        finish({});
        return;
    }

    if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
        finish({});
        return;
    }

    try {
        const rewrittenBody = rewriteResponse(parsedBody, pathname);
        if (DEBUG_TAG) {
            const endpoint = host + pathname;
            const signatureNote = hasOwn(rewrittenBody, "encrypt")
                ? "; encrypt=preserved"
                : "";
            debugAdd(
                rewrittenBody,
                SCRIPT_VERSION + " hit: " + matchedBranch + " <- " + endpoint
                    + "; changes=" + changeCount + signatureNote
            );
        }
        log(matchedBranch + " <- " + host + pathname + " changes=" + changeCount);
        finish({ body: JSON.stringify(rewrittenBody) });
    } catch (error) {
        log("处理失败，原样放行: " + String(error));
        finish({});
    }
}

main();
