#!/usr/bin/env python3
"""把 ZenmoFeiShi（怎么肥事）的 Quantumult X 签到脚本转成 Surge 可用版本。
做法：在原脚本前加一段兼容层，把 $prefs / $task.fetch / $notify 映射到 Surge 的
$persistentStore / $httpClient / $notification。原脚本逻辑不改，上游更新后每天自动重建。"""
import os, sys, urllib.request

SOURCES = {
    "WeTalk": "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/main/WeTalk.js",
    "PingMe": "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/main/PingMe.js",
}

SHIM = r"""/* ===== Surge 兼容层（wangsvven/Surge 自动生成，勿手改）=====
 * 上游：%(src)s
 * 原作者：怎么肥事 / TG@ZenMoFiShi
 */
// 运行模式：argument=checkin 只签到；argument=video 只领视频；不填则两者都做
const __MODE = (typeof $argument === 'string' ? $argument : '').trim().toLowerCase();
const __MODE_LABEL = __MODE === 'checkin' ? ' · 签到' : __MODE === 'video' ? ' · 视频' : '';
const __skipPath = (url) => {
  const m = /\/app\/(\w+)/.exec(url || ''); const p = m ? m[1] : '';
  if (__MODE === 'video' && p === 'checkIn') return '本次只领视频，跳过签到';
  if (__MODE === 'checkin' && p === 'videoBonus') return '本次只签到，跳过视频';
  return '';
};
if (typeof $task === 'undefined' && typeof $httpClient !== 'undefined') {
  globalThis.$prefs = {
    valueForKey: (k) => {
      const v = $persistentStore.read(k);
      if (k !== 'pingme_accounts_v1' || !v) return v;
      // 清掉没带参数的空账号（id 为空串的 MD5 d41d8cd98f00）
      try {
        const s = JSON.parse(v); let changed = false;
        Object.keys(s.accounts || {}).forEach(id => {
          const c = s.accounts[id].capture || {};
          if (!Object.keys(c.paramsRaw || {}).length) { delete s.accounts[id]; changed = true; }
        });
        if (changed) { s.order = (s.order || []).filter(id => s.accounts[id]); const o = JSON.stringify(s); $persistentStore.write(o, k); return o; }
      } catch (e) {}
      return v;
    },
    setValueForKey: (v, k) => $persistentStore.write(v, k),
    removeValueForKey: (k) => $persistentStore.write(null, k),
  };
  globalThis.$notify = (t, s, b, o) => {
    const url = o && (o['open-url'] || o.url);
    const body = String(b || '').split('\n').filter(l => !/本次只(签到|领视频)，跳过/.test(l)).join('\n');
    $notification.post((t || '') + __MODE_LABEL, s || '', body, url ? { url } : undefined);
  };
  globalThis.$task = {
    fetch: (req) => new Promise((resolve, reject) => {
      const skip = __skipPath(req.url);
      if (skip) return resolve({ statusCode: 200, headers: {}, body: JSON.stringify({ retcode: -9999, retmsg: skip }) });
      const method = (req.method || 'GET').toLowerCase();
      const opt = { url: req.url, headers: req.headers || {}, timeout: 30 };
      if (req.body !== undefined && method !== 'get') opt.body = req.body;
      $httpClient[method](opt, (err, resp, body) => {
        if (err) return reject({ error: String(err) });
        resolve({ statusCode: resp.status || resp.statusCode, headers: resp.headers, body });
      });
    }),
  };
}
/* ===== 兼容层结束，以下为上游原脚本 =====
 * 手动「运行」时 Surge 会给一个假的 $request（www.apple.com），
 * 这里只把真正的 API 请求当作抓取，其余情况直接执行签到。 */
;(function ($request) {
"""

TAIL = r"""
})(typeof $request !== 'undefined' && $request && /^https:\/\/api\.(wetalkapp\.com|pingmeapp\.net)\//.test($request.url) ? $request : undefined);
"""

def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Surge", "Scripts")
    os.makedirs(out, exist_ok=True)
    bad = 0
    for name, url in SOURCES.items():
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Surge-script-sync"})
            body = urllib.request.urlopen(req, timeout=60).read().decode("utf-8")
        except Exception as e:
            print(f"! {name}: {e}", file=sys.stderr); bad += 1; continue
        if "$task.fetch" not in body or "$request" not in body:
            print(f"! {name}: 上游结构变了，保留旧文件", file=sys.stderr); bad += 1; continue
        with open(os.path.join(out, f"{name}.js"), "w", encoding="utf-8") as f:
            f.write(SHIM % {"src": url} + body + TAIL)
        print(f"{name}: {len(body)} bytes")
    if bad == len(SOURCES):
        sys.exit(1)

if __name__ == "__main__":
    main()
