# YouTube 评论下载器 — 功能说明

本文档汇总了本项目已实现的所有需求。英文版本是主文档（`FEATURES.md`），本文为中文版本。

## 目录

1. [概述](#1-概述)
2. [作者](#2-作者)
3. [核心能力](#3-核心能力)
4. [输出格式](#4-输出格式)
5. [排序](#5-排序)
6. [控制面板](#6-控制面板)
7. [可靠性与安全](#7-可靠性与安全)
8. [已知限制](#8-已知限制)
9. [验收清单](#9-验收清单)

## 1. 概述

一个 Chrome/Edge Manifest V3 扩展，把 YouTube 视频页面的评论与回复导出为 CSV 文件和独立的 HTML 报告。所有操作都在浏览器本地完成，并复用当前已登录的 YouTube 会话。

## 2. 作者

- John — 作者
- Kilo — 合作者

## 3. 核心能力

### 3.1 视频识别

- 从 `https://www.youtube.com/watch?v=<id>` 中识别视频 ID。
- 支持直接打开视频，也支持 YouTube 单页应用内部跳转（每次开始都会重新读取 URL）。
- 如果不是视频页或评论已关闭，给出明确错误提示，而不是生成空文件。

### 3.2 评论抓取

- 从视频页面读取 `ytInitialData`、`INNERTUBE_API_KEY`、`INNERTUBE_CONTEXT` 和 `INNERTUBE_CLIENT_VERSION`。
- 定位 `comment-item-section` 的续页 token。
- 向 `https://www.youtube.com/youtubei/v1/next?key=<key>` 分页请求，直到续页链结束。
- 同时兼容新旧响应结构：
  - 旧的 `commentRenderer` 对象。
  - 新的 `commentViewModel` 对象：正文、作者、时间、点赞数位于 `frameworkUpdates.entityBatchUpdate.mutations[].payload.commentEntityPayload`。
  - 通过 `entityKey`、`payload.key`、`commentId` 以及 URL 解码后的形式进行实体关联。
- 支持多种续页 token 位置：`continuationEndpoint`、`button.buttonRenderer.command`、旧的 `continuations` 以及 `continuationContents`。

### 3.3 总数与完整排序

- 从 `commentsHeaderRenderer.countText` 或 `commentsEntryPointHeaderRenderer.commentCount` 解析页面显示的评论总数（支持 `1,234`、`1.2K` 与万/亿后缀）。
- 面板中显示“已下载 / 页面总数”的进度。
- 读取排序菜单（`sortMenu.sortFilterSubMenuRenderer.subMenuItems`），自动切换到“最新优先”的 token，因为“热门评论”排序可能遗漏评论。
- 实际导出数量少于页面总数时输出警告并说明可能原因。

### 3.4 多层回复

- 开启 `Include replies` 时，会展开每条一级评论的回复。
- 对回复层中的 `commentThreadRenderer` 递归展开，支持实际可达到的任意层级回复。
- 通过深度上限与共享的已访问 token 集合避免死循环。
- 每条回复都挂到它的直接父级 ID，而不是全部挂到一级评论。
- HTML 中使用嵌套 blockquote 呈现父子层级。
- 父评论缺失的回复也会在兜底区块中导出，避免丢数据。

### 3.5 作者、内容与时间

- 作者名、评论正文和点赞文本优先取自实体数据，并提供内联字段兜底。
- 评论时间由 YouTube 的相对文本（如 `2 days ago` 或中文“2天前”）按抓取时刻换算为 `YYYY-MM-DD HH:mm:ss`。
- 因此评论时间是近似值：YouTube 公开评论接口不提供精确的绝对时间。
- 视频发布时间是精确值，来自 `ytInitialPlayerResponse` 的 `publishDate`。

### 3.6 视频信息与简介

- 导出视频标题、频道名、精确发布时间和视频简介。
- 简介优先使用 `videoDetails.shortDescription`，兜底使用 `attributedDescription` 或旧版 description 结构。
- HTML 报告中简介显示在标题正下方。

### 3.7 快照时间

- 记录开始抓取的时间。
- CSV 每一行都包含专门的“快照时间”列。
- HTML 头部元信息包含 `Snapshot: YYYY-MM-DD HH:mm:ss`。
- 这样历史导出文件可以自我说明生成时间。

## 4. 输出格式

### 4.1 CSV

- UTF-8 带 BOM，Excel / Numbers 可直接打开。
- 每条一级评论或回复一行。
- 列包括：类型、评论 ID、父级 ID、作者、内容、时间、点赞数、快照时间。
- 表头为中文；`type` 取值为 `comment` 或 `reply`。
- 作者和内容字段使用引号包裹，内部引号会转义。

### 4.2 HTML

- 单文件自包含：不依赖外部 CSS、JS 或图片。
- 头部包含标题、频道、精确发布时间、快照时间、原视频链接和总条数。
- 标题下方包含视频简介区块。
- 一级评论为卡片，回复为可任意嵌套的 blockquote。
- 所有用户输入文本都经过 HTML 转义。
- 右上角浮动“打印 / Print”按钮，调用 `window.print()`，打印时自动隐藏。
- 始终包含 `@media print` 规则：白色背景、隐藏打印按钮、卡片 `break-inside: avoid`、`@page` 页边距。
- 可选 `Black & white` 模式只作用于打印输出，打印时把文字与边框切换为黑色并移除阴影；网页阅读时保持原有彩色样式。

### 4.3 文件名

- 文件名包含视频标题、视频 ID 和日期。
- 文件系统不安全字符会被替换。
- 过长标题从中间截断。

## 5. 排序

控制面板中的排序选择在导出时生效：

- 点赞最多优先（默认）：按解析后的点赞数降序。
- 最新优先：按评论时间降序。
- 最早优先：按评论时间升序。
- 点赞最少：按解析后的点赞数升序。
- 接口顺序：接口返回顺序。

排序会保持层级：一级评论与每组回复分别排序，父级始终排在子级之前。`1.2K`、`3M`、`1.2万`、`1.2亿` 等点赞文本会解析为数值。

## 6. 控制面板

- 使用 Shadow DOM 的面板固定在右下角，不影响 YouTube 原有样式。
- 面板、标题栏、内容区与工具栏弹窗均使用不透明纯色背景，页面元素不会透出并与界面混杂。
- 默认折叠为 48x48 圆形按钮，点击展开。
- 实时显示已下载数量、状态和时间戳日志。
- 提供 `Start & Export`、`Pause/Continue`、`Include replies`、`Black & white` 和排序选择。
- 自动限速：每 100 条随机短暂暂停，每 1000 条暂停 30 秒；均可被暂停/停止打断。
- 抓取完成、手动停止或严重错误后，自动下载 CSV 与 HTML（有部分数据时也会导出）。

## 7. 可靠性与安全

- 同源请求复用当前浏览器会话，不导出 Cookie。
- 数据不离开浏览器，文件写入下载目录。
- 按评论 ID 去重；缺少 ID 时使用稳定的兜底 ID。
- 个别实体缺失或异常不会中断整个抓取，已获取的数据仍会导出。

## 8. 已知限制

- 评论时间是根据相对文本推算的近似值；YouTube 公开评论接口不提供精确评论时间。
- 大视频的“热门评论”分页可能被 YouTube 限制数量。
- 如果 YouTube 返回的回复线程完全没有续页 token，则无法继续抓取这些回复。
- 扩展界面文案默认为英文；CSV 表头与评论文件名后缀仍为中文。

## 9. 验收清单

- [x] 识别当前视频，并拒绝非视频页面。
- [x] 兼容新旧结构下载一级评论。
- [x] 下载回复，包括多层回复线程。
- [x] 回复正确关联到直接父级。
- [x] 相对评论时间转换为绝对日期时间。
- [x] 导出视频频道、精确发布时间与简介。
- [x] CSV 与 HTML 均包含抓取快照时间。
- [x] 支持按时间或点赞数排序导出。
- [x] 支持打印友好与黑白 HTML。
- [x] 支持暂停、继续与自动限速。
- [x] 使用 Shadow DOM 隔离扩展界面，界面背景保持不透明。
- [x] 显示的扩展版本号在运行时从 `manifest.json` 读取。
