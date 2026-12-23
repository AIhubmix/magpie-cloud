# AIHubMix Cloud

AIHubMix Cloud 是一个 coding 客户端，内置 Coding Plan：在同一个客户端里用 Claude Code 和 Codex 写代码，Claude 与 GPT 系列模型 1 折计费，还配有一台云电脑。

## 1 折用 Claude 与 GPT

| 加油包 | Claude 与 GPT 可用额度 |
| --- | --- |
| $5 | $50 |
| **$20** | **$200** |
| $50 | $525 |
| $100 | $1,100 |

Claude 与 GPT 同价，都是 1 折。可用额度按官方 API 价格计算，两个系列共用，可以混着用。

## Coding Plan 包含什么

- **每月模型用量**：开通 Plus 就有 Claude、GPT、DeepSeek 等模型可用，用量到点自动恢复。
- **加油包**：用量不够时随时加，自动接上，任务不中断。可以叠加，每份 30 天内有效。
- **一台专属云电脑**：独立 IP，安全可靠，随 Plus 一起开通，不用另外买服务器。
- **已有的订阅和 Key**：你自己的 Claude、ChatGPT 订阅和 API Key，也能加进客户端一起用。

## 客户端能做什么

- **Claude Code 和 Codex 都能用**：每个对话自己选，做到一半也能换另一个接着做。
- **直接改你电脑上的项目**：Agent 在你授权的电脑上读写文件、运行命令。
- **边做边看**：改动、文件、网页预览和终端都在对话右侧。
- **多件事一起做**：分屏同时看几个对话，子代理并行处理。
- **用量看得清**：剩多少、什么时候重置、每一笔加油包扣了多少，都能查到。

## 云电脑有什么用

- **独立 IP，安全可靠**：每个账号一台专属主机，独享固定出口 IP，不和别人共用，账号环境长期稳定。你自己的订阅在这台主机上登录授权，AIHubMix 不保存、不中转你的凭据。
- **合上电脑也不停**：任务在云电脑上跑，关掉客户端、合上电脑，也会继续跑完。
- **不占你的电脑**：独立的 Linux 环境，4 核 CPU、8 GB 内存，装依赖、跑测试都在云端完成。
- **看得见，也能上手**：随时打开远程桌面看 Agent 在做什么，需要登录网站或输入验证码时，自己接手操作。
- **手机上接着看**：出门在外也能查看进度、回复和批准。
- **定时自动运行**：把重复的工作交给它，到点就跑。

在哪里跑由你选：项目在本机，就用你的电脑；要长时间跑，就交给云电脑。

## 开始使用

1. 安装这个插件，在侧栏打开 **AIHubMix Cloud**。
2. 点 **安装客户端**，下载和安装都在 magpie 里完成，不用去网页。
3. 在客户端里登录并开通 Plus，选 Claude Code 或 Codex 开始写代码。
4. 用量不够时，在客户端里买加油包接着用。

macOS 需要 13 或更高版本。Windows 下载完会打开安装程序，按提示完成即可。

## 常见问题

**没有 Plus 能用吗？** 可以登录和浏览，运行任务和购买加油包需要先开通 Plus。

**加油包能在别的工具里用吗？** 不能，只在 AIHubMix Cloud 里使用。想在 magpie 里用 AIHubMix 的 API，请到「供应商」页添加 AiHubMix。

**价格会变吗？** 可能随模型更新调整，以[价格说明](https://docs.aihubmix.com/cn/cloud/account/pricing-and-usage?utm_source=magpie&utm_medium=plugin&utm_content=readme_pricing)为准。

## 插件会做什么

它在侧栏加一个页面，并在本机（127.0.0.1）运行一个小服务。只有你点了安装，它才从 AIHubMix 官方地址下载客户端，核对校验值后安装；在 Mac 上还会核对开发者签名和 Apple 公证。它不读取你的 Agent 会话和 magpie 的数据，也不上传任何内容。

---

# AIHubMix Cloud (English)

A coding app with a coding plan built in. Use Claude Code and Codex in one place, with Claude and GPT models billed at 90% off, plus a cloud computer of your own.

| Top-up pack | Usage of Claude and GPT |
| --- | --- |
| $5 | $50 |
| **$20** | **$200** |
| $50 | $525 |
| $100 | $1,100 |

Claude and GPT cost the same: 90% off. Usage is counted at official API prices, and both draw on the same balance.

- **Monthly usage**: Plus includes Claude, GPT, DeepSeek and other models, and usage resets on its own.
- **Top-up packs** pick up when you need more, so tasks keep going. They need Plus, can be stacked, last 30 days, and are used in AIHubMix Cloud.
- **A cloud computer** comes with Plus: a dedicated Linux machine with 4 vCPU and 8 GB of memory. Its fixed IP is yours alone, so your accounts work from one stable place, and your own subscriptions sign in on that machine: AIHubMix neither stores nor relays those credentials. Tasks there keep running after you close your laptop, and you can watch or take over through a remote desktop, or check in from your phone.
- **Your own** Claude and ChatGPT subscriptions and API keys work in the app too.

## Get started

1. Install this plugin and open **AIHubMix Cloud** in the sidebar.
2. Press **Install the app**. It downloads and installs from inside magpie.
3. Sign in, subscribe to Plus, and start a task with Claude Code or Codex.

Prices may change: see [current pricing](https://docs.aihubmix.com/en/cloud/account/pricing-and-usage?utm_source=magpie&utm_medium=plugin&utm_content=readme_pricing).

## What this plugin does

It adds a page to the sidebar and runs a small service on this computer (127.0.0.1). Only when you press install does it download the app from AIHubMix's own address, check its checksum and install it; on a Mac it also checks the developer signature and Apple's notarization. It reads neither your agents' sessions nor magpie's data, and uploads nothing. It adds no provider: to use AIHubMix's API in magpie, add AiHubMix on the Providers page.
