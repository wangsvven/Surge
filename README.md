# Surge 完美分流

Surge iOS 自用配置。思路参考 [n0de-sudo/Perfect-Rules](https://github.com/n0de-sudo/Perfect-Rules)：**按服务分组，每组都能自己选地区；规则托管在本仓库，每天自动同步上游**。

> 仓库是公开的：不放订阅链接、MITM 证书、远程控制密码，这些只在手机上填写。

## 🚀 快速开始

| 客户端 | 配置文件 | 功能 | 使用方式 |
|---|---|---|---|
| Surge iOS 6.2+ | [`Surge.conf`](./Surge/Surge.conf) | 完美分流 / 广告拦截 / DNS 防污染 | 从 URL 安装，按段落同步（推荐） |
| Surge iOS 旧版本 | [`Local.example.conf`](./Surge/Local.example.conf) | 同上 | 本地配置 + `#!include` |

**远程配置地址**

```text
https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Surge.conf
```

### 方式一：Surge iOS 6.2.0 及以上（推荐）

1. Surge → 配置 → 从 URL 下载配置，粘贴上面的地址。
2. 选择保持同步的段落：勾选 **[Rule]、[Host]、[URL Rewrite]**，**不要勾 [Proxy Group]**，也不要选「完全托管」。
3. 在本地的 [Proxy Group] 里，把 `全部节点` 的 `policy-path=请替换为你自己的订阅地址` 换成你的订阅。
4. MITM 页生成并信任证书；需要远程控制再在 [General] 填 `external-controller-access`、`http-api` 密码。

### 方式二：旧版本

1. 同上安装 Surge.conf，文件名保持 **Surge.conf**。
2. 新建配置 **Local.conf**，粘贴 `Local.example.conf`，填好订阅后启用。规则、Host、重写会跟着仓库更新。

## 🧩 策略组

| 组 | 默认 | 说明 |
|---|---|---|
| 全部节点 | — | 订阅里的全部节点，已过滤「剩余流量 / 到期」等信息节点 |
| 自动选择 | Smart | 全部节点里自动挑最快 |
| 香港 / 台湾 / 日本 / 新加坡 / 韩国 / 美国节点 | Smart | 按节点名筛选地区，自动挑最快 |
| 节点选择 | 自动选择 | 总开关，下面多数服务组默认跟随它 |
| AI | 美国节点 | ChatGPT、Claude、Gemini 等；不含香港 |
| Emby | 节点选择 | 公益服与常见 Emby 服务器，可切 DIRECT |
| YouTube、Netflix、Disney+、TikTok、Spotify、Telegram、X、Facebook、PayPal、Amazon、GitHub、谷歌服务、微软服务、游戏平台 | 节点选择 | 每组都可单独切地区 |
| 苹果服务、哔哩哔哩、国内网站 | DIRECT | |
| 广告拦截 | REJECT | 偶尔误杀时可临时切 DIRECT |
| 漏网之鱼 | 节点选择 | 没匹配到任何规则的流量 |

## 📜 分流顺序

1. YouTube QUIC 回落 TCP
2. 🚫 广告 / 隐私拦截（[SukkaW](https://ruleset.skk.moe) + 自定义）
3. ✍️ 自定义规则 `Rules/Custom/`
4. 🤖 AI → 📀 Emby → ▶️ YouTube → 🎬 流媒体 → 💬 社交 → 💳 支付购物 → 🛠 GitHub / 微软 / 谷歌 / 苹果 → 📺 哔哩哔哩 → 🎮 游戏
5. 🇨🇳 国内网站、🏠 局域网、GEOIP CN → DIRECT
6. 🐟 漏网之鱼

## 📁 规则

| 路径 | 说明 |
|---|---|
| `Surge/Rules/*.list` | 服务规则，GitHub Actions 每天北京时间 04:00 从上游同步并转成 Surge 格式，**不要手改** |
| `Surge/Rules/Custom/*.list` | 自己维护的规则（Direct、Reject、AI、US、Proxy），优先级高于服务规则 |
| `scripts/sync_rules.py` | 同步脚本，上游与对应关系写在文件开头 |

上游：服务规则来自 [n0de-sudo/Perfect-Rules](https://github.com/n0de-sudo/Perfect-Rules)，国内规则来自 [SukkaW](https://ruleset.skk.moe)。AI 合并了 Perfect-Rules、SukkaW、[Repcz/Tool](https://github.com/Repcz/Tool)、[ConnersHua/RuleGo](https://github.com/ConnersHua/RuleGo) 四个上游并去重；Emby 来自 Repcz/Tool 与 [blackmatrix7](https://github.com/blackmatrix7/ios_rule_script)。同步时 IP 规则统一加 `no-resolve`，避免提前触发 DNS 解析。

## 🧱 模块

| 模块 | 地址 | 说明 |
|---|---|---|
| WeTalk 签到 | `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Modules/WeTalk.sgmodule` | 签到每天 08:20、20:20；视频每 3 小时（:40） |
| PingMe 签到 | `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Modules/PingMe.sgmodule` | 签到每天 08:30、20:30；视频每 3 小时（:50） |

首次使用：开启 MITM 并信任证书 → 打开 App 刷新一次余额 → 收到「新账号已入库」通知即完成，多账号依次登录抓取即可。

脚本来自 [ZenmoFeiShi/Qx](https://github.com/ZenmoFeiShi/Qx)（怎么肥事），原版只支持 Quantumult X。`scripts/build_scripts.py` 在原脚本前加 Surge 兼容层生成 `Surge/Scripts/*.js`，随规则每天自动同步上游。

## 国内拉取

raw.githubusercontent.com 在 Surge 未启动时可能连不上，可换成 jsDelivr：
`https://cdn.jsdelivr.net/gh/wangsvven/Surge@main/Surge/Surge.conf`（约 12 小时缓存）。
