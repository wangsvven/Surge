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

1. Surge → 配置 → 从 URL 下载配置，填入：
   `https://raw.githubusercontent.com/wangsvven/Surge/main/Surge/Surge.conf`
   保存后文件名保持为 **Surge.conf**（Local.conf 靠这个名字引用）。
2. 新建一个配置 **Local.conf**，把 `Local.example.conf` 的内容粘贴进去：
   - 把 `policy-path=请替换为你自己的订阅地址` 换成机场订阅；
   - 改好 `external-controller-access`、`http-api` 的密码；
   - 在 MITM 页生成并信任证书。
3. 启用 **Local.conf**。以后规则、Host、重写跟随仓库更新；策略组和 [General] 在本地改。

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
