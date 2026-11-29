# YouTube 评论下载器 (YouTube Comment Downloader)

A small Chrome/Edge Manifest V3 extension that exports all comments and replies from a YouTube video page to **CSV** and a readable **HTML** file. It is completely free and runs locally in your browser.

## Features

- Detects the video ID from the current `https://www.youtube.com/watch?v=<id>` URL.
- Exports the video channel, exact publish date/time and description into the HTML header.
- Reads the page's Innertube configuration and comment continuation token, then crawls top-level comments plus their replies.
- Floating control panel in the lower-right corner of the video page; can be collapsed to a circular button.
- Live progress, status and log output, with **Pause / Continue** support.
- Automatic rate limiting (short pauses every 100 comments, longer pause every 1000) to avoid being blocked.
- Optional "include replies" switch to skip reply threads; nested reply threads are expanded recursively.
- Export sorting: default API order, oldest/newest first, or most/fewest likes.
- "黑白打印" (black & white) switch plus print-safe CSS and an in-page Print button for the HTML export.
- Automatically downloads both files when crawling finishes, is stopped, or hits an error:
  - `*_评论.csv` — UTF-8 with BOM, opens cleanly in Excel / Numbers.
  - `*_评论.html` — self-contained HTML with replies nested under their parent comment, styled like the reference Python script.
- The injected UI lives in a **Shadow DOM**, so it does not alter the original YouTube layout or styling.

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions` (or `edge://extensions`) in your browser.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select this project folder.
5. Open any YouTube video page; the collapsed red button appears in the bottom-right corner.

> The extension uses the same-origin YouTube page request together with your current browser session, so make sure you are signed in if the video requires it.

## Usage

1. Navigate to a video, e.g. `https://www.youtube.com/watch?v=dQw4w9WgXcQ`.
2. Click the red floating button to expand the panel.
3. Optionally choose whether to include replies, a black & white print style, and a sort order.
4. Click **开始下载并导出** ("Start downloading and export").
5. Optionally use **暂停** / **继续** to pause or resume.
6. Once finished (or stopped), the CSV and HTML files are downloaded automatically. Open the HTML and click **打印 / Print** to print.

The panel stays collapsed by default and only occupies a 48×48 px circle, so watching is unaffected.

## Output format

**CSV columns:** `类型, 评论ID, 父级ID, 作者, 内容, 时间, 点赞数`

- `类型` is `comment` for top-level comments and `reply` for replies.
- `父级ID` is empty for top-level comments and holds the parent comment ID for replies.
- `时间` is an absolute `YYYY-MM-DD HH:mm:ss`. YouTube's comment API only returns relative text (e.g. `2 days ago`), so the extension subtracts that interval from the crawl time; it is an approximation, not a value YouTube itself exposes.

**HTML output:** video title, channel name, exact video publish date/time, video description, link to the original video, total count, and every top-level comment with its replies shown as arbitrarily nested blockquotes. Replies whose parent is missing are still exported in a fallback block. When "黑白打印" is enabled the page is monochrome; the generated file also includes `@media print` rules and a Print button. All user-supplied text is HTML-escaped.

Filenames follow `<video title>_<video id>_<YYMMDD>_评论.{csv,html}` and are sanitized for the filesystem.

## Project structure

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension configuration (Manifest V3, content script, permissions). |
| `content.js` | All page logic: UI, Innertube requests, pause/resume, CSV and HTML generation. |
| `popup.html` / `popup.css` / `popup.js` | Toolbar popup with instructions (popup-only styles are **not** injected into video pages). |
| `icons/` | Extension icons for 16/48/128 px slots. |

## How it works

1. The content script fetches the current watch page HTML and extracts `ytInitialData`, `INNERTUBE_API_KEY` and `INNERTUBE_CONTEXT`.
2. It locates the `comment-item-section` continuation token in `ytInitialData`.
3. It posts each continuation token to `https://www.youtube.com/youtubei/v1/next` and collects `commentThreadRenderer` items plus the next-page token.
4. YouTube splits modern comment responses in two: the thread item only carries a `commentViewModel.commentViewModel` reference (`commentId` / `commentKey`), while the real text, author, time and likes live in `frameworkUpdates.entityBatchUpdate.mutations` (`payload.commentEntityPayload`). The extension joins the two by `commentKey` / `commentId`.
5. Reply threads found in each comment thread are expanded through their own continuation tokens when enabled, using the same entity join.

## Notes

- Crawling uses YouTube's public Innertube endpoints with the current page's session. Respect the platform's rate limits and terms of service.
- Large comment sections can take a while; the built-in pauses are intentional.
- Comment publish time comes from YouTube as relative text and may be localized by your account settings. The extension converts English/Chinese relative times to absolute dates using the crawl time; video publish time is exact (`publishDate` from `ytInitialPlayerResponse`).
- No data is uploaded anywhere: everything runs in your browser and is saved to your Downloads folder.
