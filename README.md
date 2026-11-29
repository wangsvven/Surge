# Surge

Surge iOS 自用配置、分流规则与模块。参考 [Rabbit-Spec/Surge](https://github.com/Rabbit-Spec/Surge)、[Repcz/Tool](https://github.com/Repcz/Tool) 的结构，基础配置源自 [ClashConnectRules/Surge](https://github.com/ClashConnectRules/Surge)，规则集主要来自 [SukkaW](https://ruleset.skk.moe) 与 [blackmatrix7](https://github.com/blackmatrix7/ios_rule_script)。

> 仓库是公开的：不放订阅链接、MITM 证书、远程控制密码。这些只写在手机上的 Local.conf。

## 目录

| 路径 | 说明 |
|---|---|
| `Surge/Surge.conf` | 公开主配置（托管配置，Surge 每天自动拉取） |
| `Surge/Local.example.conf` | 手机本地配置模板，填入私密信息后使用 |
| `Surge/Rules/*.list` | 自定义分流规则 |
| `Surge/Modules/*.sgmodule` | 模块 |

## 安装

### 方式一：Surge iOS 6.2.0 及以上（推荐）

1. Surge → 配置 → 从 URL 下载配置，填入：
   `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Surge.conf`
2. Surge 会询问哪些段落保持与仓库同步：勾选 **[Rule]、[Host]、[URL Rewrite]**，**不要勾 [Proxy Group]**（订阅地址要在本地填），也不要选「完全托管」。
3. 其余段落会复制成本地可编辑的部分：在 [Proxy Group] 里把 `policy-path=请替换为你自己的订阅地址` 换成订阅，在 [General] 填 `external-controller-access`、`http-api` 密码，在 MITM 页生成并信任证书。

### 方式二：旧版本，用 #!include

1. 同上，从 URL 安装 Surge.conf，文件名保持 **Surge.conf**。
2. 新建配置 **Local.conf**，粘贴 `Local.example.conf`，按注释填写订阅、密码和证书。
3. 启用 Local.conf。它的 [Rule]、[Host]、[URL Rewrite] 用 `#!include Surge.conf` 引用托管配置，跟随仓库更新，这几段在 App 里只读；策略组和 [General] 在本地改。

> 托管配置只在 Surge 主程序运行时更新，默认每 86400 秒检查一次。

## 模块

| 模块 | 地址 |
|---|---|
| WeTalk 签到 | `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Modules/WeTalk.sgmodule` |

## 自定义规则

| 规则 | 策略 | 地址 |
|---|---|---|
| Direct | DIRECT | `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Rules/Direct.list` |
| Reject | REJECT | `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Rules/Reject.list` |
| AI | AI | `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Rules/AI.list` |
| Proxy | Automatic | `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Rules/Proxy.list` |
| US | United States | `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Rules/US.list` |

## 国内拉取

raw.githubusercontent.com 在 Surge 未启动时可能连不上，可换成 jsDelivr：
`https://cdn.jsdelivr.net/gh/wangsvven/Surge@main/Surge/Surge.conf`（有约 12 小时缓存）。
