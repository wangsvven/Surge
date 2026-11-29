#!/usr/bin/env python3
"""从上游拉取分流规则，转换成 Surge 格式，写入 Surge/Rules/。
上游：n0de-sudo/Perfect-Rules（Shadowrocket 列表）、SukkaW ruleset.skk.moe（国内）。
Surge/Rules/Custom/ 下是自己维护的规则，不会被覆盖。"""
import os, sys, urllib.request

PR = "https://raw.githubusercontent.com/n0de-sudo/Perfect-Rules/main/Shadowrocket/rules/"
SKK = "https://ruleset.skk.moe/List/"
SOURCES = {
    # AI：多个活跃上游合并去重
    "AI": [PR + "ai.list", SKK + "non_ip/ai.conf",
           "https://raw.githubusercontent.com/Repcz/Tool/X/Surge/Rules/AI.list",
           "https://raw.githubusercontent.com/ConnersHua/RuleGo/master/Surge/Ruleset/Extra/AI.list"],
    # Emby：公益服 / 常见服务器域名 + 通用 Emby
    "Emby": ["https://raw.githubusercontent.com/Repcz/Tool/X/Surge/Rules/Emby.list",
             "https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Surge/Emby/Emby.list"],
    "YouTube": [PR + "youtube.list"],
    "Netflix": [PR + "Netflix.list"],
    "Disney": [PR + "Disney.list"],
    "Spotify": [PR + "Spotify.list"],
    "Telegram": [PR + "Telegram.list"],
    "PayPal": [PR + "PayPal.list"],
    "Twitter": [PR + "Twitter.list"],
    "Facebook": [PR + "Facebook.list"],
    "Amazon": [PR + "Amazon.list"],
    "GitHub": [PR + "GitHub.list"],
    "Microsoft": [PR + "Microsoft.list"],
    "Google": [PR + "Google.list"],
    "Apple": [PR + "Apple.list"],
    "BiliBili": [PR + "BiliBili.list"],
    "TikTok": [PR + "TikTok.list"],
    "Game": [PR + "game.list"],
    "China": [SKK + "non_ip/domestic.conf", SKK + "non_ip/direct.conf", SKK + "ip/domestic.conf"],
}
RENAME = {"HOST": "DOMAIN", "HOST-SUFFIX": "DOMAIN-SUFFIX", "HOST-KEYWORD": "DOMAIN-KEYWORD",
          "HOST-WILDCARD": "DOMAIN-WILDCARD", "IP6-CIDR": "IP-CIDR6"}
OK = {"DOMAIN", "DOMAIN-SUFFIX", "DOMAIN-KEYWORD", "DOMAIN-WILDCARD", "IP-CIDR", "IP-CIDR6",
      "IP-ASN", "USER-AGENT", "URL-REGEX"}
IP = {"IP-CIDR", "IP-CIDR6", "IP-ASN"}
# 上游里过宽、会把非 AI 流量拖进 AI 组的条目
EXCLUDE = {"AI": {"DOMAIN-SUFFIX,gateway.icloud.com", "DOMAIN-SUFFIX,apps.mzstatic.com",
                  "DOMAIN,graph.facebook.com", "DOMAIN-WILDCARD,scontent-*.xx.fbcdn.net",
                  "DOMAIN,api.github.com", "DOMAIN,cp4.cloudflare.com", "DOMAIN-SUFFIX,muse.ai"}}

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Surge-rule-sync"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8", "replace")

def convert(text):
    out = []
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith(("#", "//", ";")):
            continue
        parts = [p.strip() for p in line.split(",")]
        t = RENAME.get(parts[0].upper(), parts[0].upper())
        if t not in OK or len(parts) < 2 or not parts[1]:
            continue
        if t == "URL-REGEX":
            out.append(line)  # 正则里可能有逗号，原样保留
            continue
        rule = f"{t},{parts[1]}"
        if t in IP:
            rule += ",no-resolve"  # 避免规则集触发提前 DNS 解析
        out.append(rule)
    return out

def main():
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Surge", "Rules")
    failed = []
    for name, urls in SOURCES.items():
        rules, seen = [], set()
        try:
            for u in urls:
                for r in convert(fetch(u)):
                    if r not in seen and r not in EXCLUDE.get(name, ()):
                        seen.add(r); rules.append(r)
        except Exception as e:
            print(f"! {name}: {e}", file=sys.stderr); failed.append(name); continue
        if len(rules) < 5:
            print(f"! {name}: only {len(rules)} rules, keep old file", file=sys.stderr); failed.append(name); continue
        head = [f"# NAME: {name}", "# 自动同步，请勿手动编辑；自定义规则写在 Rules/Custom/",
                *[f"# SOURCE: {u}" for u in urls], f"# TOTAL: {len(rules)}"]
        with open(os.path.join(root, f"{name}.list"), "w", encoding="utf-8") as f:
            f.write("\n".join(head + rules) + "\n")
        print(f"{name}: {len(rules)}")
    if len(failed) == len(SOURCES):
        sys.exit(1)

if __name__ == "__main__":
    main()
