# YouTube 评论下载器

一个 Chrome/Edge Manifest V3 扩展，把 YouTube 视频页面的全部评论与回复导出为 **CSV** 和可读的 **HTML** 报告。完全免费，全部在浏览器本地运行。

## 功能特点

- 从当前 `https://www.youtube.com/watch?v=<id>` 识别视频 ID，每次运行都会重新检查。
- 读取页面显示的评论总数，并显示已下载进度。
- 自动切换到“最新优先”排序，因为 YouTube 的“热门评论”排序可能遗漏部分评论。
- 抓取一级评论及回复线程，并递归抓取“回复的回复”（实际可达到的任意层级）。
- 同时兼容旧的 `commentRenderer` 结构与新的 ViewModel + `commentEntityPayload` 结构。
- 在 HTML 头部导出视频频道、精确发布时间和视频简介。
- 在 CSV 与 HTML 中记录抓取快照时间，便于日后确认下载时间。
- 把 YouTube 的相对评论时间换算为绝对时间 `YYYY-MM-DD HH:mm:ss`（本质上为近似值）。
- 导出时默认按点赞最多排序，也可选择最新优先、最早优先、点赞最少或接口顺序。
- 黑白打印开关、打印友好 CSS 以及 HTML 页面内的打印按钮。
- 页面右下角浮动控制面板，可折叠为圆形按钮。
- 实时显示进度、状态与带时间戳的日志，支持暂停/继续。
- 自动限速：每 100 条随机短暂暂停，每 1000 条暂停 30 秒。
- 可关闭“包含回复”，只下载一级评论。
- 注入的界面位于 **Shadow DOM** 中，不会影响 YouTube 原有布局与样式。

## 安装

1. 克隆或下载本仓库。
2. 在浏览器打开 `chrome://extensions`（或 `edge://extensions`）。
3. 开启 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择本项目文件夹。
5. 打开任意 YouTube 视频页面，右下角会出现折叠的红色按钮。

> 扩展通过当前浏览器的 YouTube 会话发送同源请求；如果视频需要登录，请确保已登录。

### 预构建版本

每次打标签（或手动运行工作流）都会发布：

- `youtube-comments-<version>.zip` — 解压后使用 **加载已解压的扩展程序**（最可靠的安装方式）。
- `youtube-comments-<version>.crx` — 使用项目发布密钥签名的 CRX3 文件。
- `SHA256SUMS.txt` — 两个产物的校验和。

Windows/macOS 上的 Chrome 可能拒绝非商店 CRX；此时请使用 ZIP 加 **加载已解压的扩展程序**。在 Chromium/Linux，或企业策略允许非商店扩展时，可在开发者模式下把 CRX 拖入 `chrome://extensions`。

### 发布新版本

修改 `manifest.json` 中的 `version`，提交后推送形如 `v1.6.1` 的标签（或手动运行 **Build and release CRX** 工作流）。工作流需要仓库密钥 `CRX_PRIVATE_KEY`，内容为用于签名 CRX 的 PEM 私钥。请保持该密钥稳定：扩展 ID 由它派生。

## 使用

1. 打开视频页面，例如 `https://www.youtube.com/watch?v=dQw4w9WgXcQ`。
2. 点击右下角红色浮动按钮展开面板。
3. 根据需要勾选 `Include replies`、`Black & white`，并选择导出排序方式。抓取本身固定使用 “Newest first” 以提高完整性。
4. 点击开始按钮。
5. 运行过程中可使用暂停/继续。
6. 抓取完成、手动停止或出错后，CSV 与 HTML 会自动下载。打开 HTML 后点击打印按钮即可打印。

面板默认折叠，仅占 48x48 像素的圆形区域，不影响观看。

## 输出格式

**CSV：** UTF-8 带 BOM，每条一级评论或回复一行。表头含义如下：

| 字段 | 含义 |
| --- | --- |
| 类型 | 一级评论为 `comment`，回复为 `reply` |
| 评论ID | YouTube 评论 ID（缺失时使用稳定兜底 ID） |
| 父级ID | 一级评论为空，回复为直接父级 ID |
| 作者 | 显示名称 |
| 内容 | 评论文本 |
| 时间 | 绝对时间 `YYYY-MM-DD HH:mm:ss`，由相对时间近似换算 |
| 点赞数 | YouTube 显示的点赞文本 |
| 快照时间 | 本次抓取开始的时间 |

**HTML：** 包含视频标题、频道名、精确发布时间、快照时间、视频简介、原视频链接、总条数，以及每条一级评论和嵌套为 blockquote 的回复。父级缺失的回复也会在兜底区块中导出。黑白打印只影响打印输出，网页阅读时仍保持原有彩色样式；所有报告都自带 `@media print` 规则和打印按钮。所有用户输入文本都经过 HTML 转义。

下载文件名包含视频标题、视频 ID、日期以及本地化的评论标识，并会清理文件系统不安全字符。

## 项目结构

| 文件 | 用途 |
| --- | --- |
| `manifest.json` | 扩展配置（Manifest V3、内容脚本、权限）。 |
| `content.js` | 页面逻辑：界面、Innertube 请求、暂停/继续、排序、CSV 与 HTML 生成。 |
| `popup.html` / `popup.css` / `popup.js` | 工具栏弹窗说明（弹窗样式**不会**注入视频页面）。 |
| `AGENTS.md` | 版本管理、文档与提交规范（面向贡献者与代理）。 |
| `.opencode/skills/youtube-comments-ui/SKILL.md` | 面板与弹窗的可复用 UI 设计与交互技能文档。 |
| `icons/` | 16/48/128 像素扩展图标。 |
| `FEATURES.md` / `FEATURES.zh.md` | 完整的中英文功能说明文档。 |
| `README.zh.md` | 本中文 README。 |

## 工作原理

1. 内容脚本读取当前视频页 HTML，提取 `ytInitialData`、`ytInitialPlayerResponse`、`INNERTUBE_API_KEY` 和 `INNERTUBE_CONTEXT`。
2. 在 `ytInitialData` 中定位 `comment-item-section` 的续页 token，读取评论区头部显示的总数与排序菜单，并切换到“最新优先”的 token。
3. 将续页 token POST 到 `https://www.youtube.com/youtubei/v1/next`，收集 `commentThreadRenderer` 条目与下一页 token。
4. YouTube 现代评论响应分成两部分：线程条目只带 `commentViewModel.commentViewModel` 引用（`commentId` / `commentKey`），正文、作者、时间和点赞数位于 `frameworkUpdates.entityBatchUpdate.mutations`（`payload.commentEntityPayload`）。扩展通过 `commentKey` / `commentId` 进行关联。
5. 回复线程通过各自的续页 token 展开，遇到嵌套的 `commentThreadRenderer` 时递归处理。

## 说明

- 抓取使用 YouTube 公开的 Innertube 接口与当前页面会话，请遵守平台限速与服务条款。
- 大评论区可能需要较长时间，内置暂停是刻意设计的。
- YouTube 评论接口只返回相对时间，且会随账号语言本地化。扩展会按抓取时刻把中英文相对时间换算为绝对日期；视频发布时间来自 `ytInitialPlayerResponse` 的 `publishDate`，是精确值。
- 数据不会上传到任何地方：全部在浏览器中运行，并保存到下载目录。

## 作者

- John — 作者
- Kilo — 合作者
