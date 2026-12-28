# AIHubMix Cloud

AIHubMix Cloud 是一个 coding 客户端，内置 Coding Plan：在同一个客户端里用 Claude Code 和 Codex 写代码，Claude 与 GPT 系列模型 1 折计费，还配有一台云电脑。

**安装这个插件，会同时在你的电脑上装好 AIHubMix Cloud 客户端**（约 130 MB），装好后自动打开，登录就能用。

## 1 折用 Claude 与 GPT

- **1 折计费**：Claude 与 GPT 系列同价，都按官方 API 价格的 1 折算，可以混着用。
- **每月自带用量**：开通 Plus 就有 Claude、GPT、DeepSeek 等模型可用，用量到点自动恢复。
- **用量随时加**：不够时加一份加油包，1 折计费，自动接上，任务不中断。
- **自己的订阅也能用**：Claude、ChatGPT 订阅和 API Key 都能加进客户端，随时切换。

## 客户端能做什么

- **Claude Code 和 Codex 都能用**：每个对话自己选，做到一半也能换另一个接着做。
- **直接改你电脑上的项目**：Agent 在你授权的电脑上读写文件、运行命令。
- **边做边看**：改动、文件、网页预览和终端都在对话右侧。
- **多件事一起做**：分屏同时看几个对话，子代理并行处理。
- **用量看得清**：剩多少、什么时候重置、花在哪些任务上，都能查到。

## 自带一台专属云电脑

- **独立 IP，安全可靠**：每个账号一台专属主机，独享固定出口 IP，不和别人共用，账号环境长期稳定。你自己的订阅在这台主机上登录授权，AIHubMix 不保存、不中转你的凭据。
- **合上电脑也不停**：任务在云电脑上跑，关掉客户端、合上电脑，也会继续跑完。
- **不占你的电脑**：独立的 Linux 环境，4 核 CPU、8 GB 内存，装依赖、跑测试都在云端完成。
- **看得见，也能上手**：随时打开远程桌面看 Agent 在做什么，需要登录网站或输入验证码时，自己接手操作。
- **手机上接着看**：出门在外也能查看进度、回复和批准。
- **定时自动运行**：把重复的工作交给它，到点就跑。

在哪里跑由你选：项目在本机，就用你的电脑；要长时间跑，就交给云电脑。

## 开始使用

1. 安装这个插件，AIHubMix Cloud 客户端会自动下载、安装，装好后自动打开。
2. 想看进度或取消，在侧栏打开 **AIHubMix Cloud**。
3. 在客户端里登录并开通 Plus，选 Claude Code 或 Codex 开始写代码。

macOS 需要 13 或更高版本。Windows 下载完会打开安装程序，按提示完成即可。

## 常见问题

**没有 Plus 能用吗？** 可以登录和浏览全部功能，运行任务需要[开通 Plus](https://docs.aihubmix.com/cn/cloud/account/plus?utm_source=magpie&utm_medium=plugin&utm_content=readme_plan)。

**1 折能在别的工具里用吗？** 只在 AIHubMix Cloud 里使用。想在 magpie 里用 AIHubMix 的 API，请到「供应商」页添加 AiHubMix。

## 插件会做什么

它在侧栏加一个页面，并在本机（127.0.0.1）运行一个小服务。第一次安装插件时，它会从 AIHubMix 官方地址下载客户端，核对校验值后安装并打开，途中可以取消；电脑上已有客户端就不会重复安装。之后更新插件、重启 magpie，或者你删掉了客户端，它都不会再自动安装，只有你点了安装，或者移除插件后重新添加才会。Linux 没有客户端，不会下载任何东西。在 Mac 上还会核对开发者签名和 Apple 公证。它不读取你的 Agent 会话；magpie 的数据里，它只看插件列表中自己的那一条，用来判断是不是刚安装。它不上传任何内容。

---

# AIHubMix Cloud

A coding app with a coding plan built in. Use Claude Code and Codex in one place, with Claude and GPT models billed at 90% off, plus a cloud computer of your own.

**Installing this plugin also installs the AIHubMix Cloud app on your computer** (about 130 MB) and opens it, ready for you to sign in.

- **90% off**: Claude and GPT cost the same, a tenth of official API prices.
- **Monthly usage**: Plus includes Claude, GPT, DeepSeek and other models, and usage resets on its own.
- **More when you need it**: top-up packs, billed at 90% off, pick up on their own, so tasks keep going.
- **A cloud computer** comes with Plus: a dedicated Linux machine with 4 vCPU and 8 GB of memory. Its fixed IP is yours alone, so your accounts work from one stable place, and your own subscriptions sign in on that machine: AIHubMix neither stores nor relays those credentials. Tasks there keep running after you close your laptop, and you can watch or take over through a remote desktop, or check in from your phone.
- **Your own** Claude and ChatGPT subscriptions and API keys work in the app too.

## Get started

1. Install this plugin. The AIHubMix Cloud app downloads, installs and opens by itself. It needs macOS 13 or later, or Windows, where the installer opens for you to finish.
2. To see how far it is, or to cancel, open **AIHubMix Cloud** in the sidebar.
3. Sign in, subscribe to Plus, and start a task with Claude Code or Codex.

Running tasks needs Plus: [about Plus](https://docs.aihubmix.com/en/cloud/account/plus?utm_source=magpie&utm_medium=plugin&utm_content=readme_plan). The 90% off is for use in AIHubMix Cloud.

## What this plugin does

It adds a page to the sidebar and runs a small service on this computer (127.0.0.1). When the plugin is first installed, it downloads the app from AIHubMix's own address, checks its checksum, installs it and opens it; you can cancel on the way, and an app you already have is left alone. After that, updating the plugin, restarting magpie or removing the app never installs it again: only the install button does, or removing this plugin and adding it anew. There is no app for Linux, so nothing is downloaded there. On a Mac it also checks the developer signature and Apple's notarization. It doesn't read your agents' sessions; of magpie's data it reads only its own entry in the plugin list, to tell whether it was just added. It uploads nothing. It adds no provider: to use AIHubMix's API in magpie, add AiHubMix on the Providers page.
