# YouTube Comments Downloader

A small Chrome/Edge Manifest V3 extension that exports all comments and replies from a YouTube video page to **CSV** and a readable **HTML** report. It is completely free and runs locally in your browser.

## Features

- Detects the video ID from the current `https://www.youtube.com/watch?v=<id>` URL and re-checks it on every run.
- Reads the page-reported total comment count and shows download progress against it.
- Automatically switches to the "Newest first" sort because YouTube's "Top comments" ordering may omit comments.
- Crawls top-level comments plus reply threads, including replies to replies at arbitrary practical depth.
- Supports both the legacy `commentRenderer` schema and the current ViewModel plus `commentEntityPayload` schema.
- Exports the video channel, exact publish date/time and video description into the HTML header.
- Records a snapshot timestamp in both CSV and HTML so historical exports are self-describing.
- Converts YouTube's relative comment times into absolute `YYYY-MM-DD HH:mm:ss` values (approximate by nature).
- Sorting at export time: most likes first by default, oldest/newest first, fewest likes, or raw API order.
- Black-and-white switch, print-safe CSS and an in-page Print button for the HTML report.
- Floating control panel in the lower-right corner; can be collapsed to a circular button.
- Live progress, status and timestamped log output, with pause/continue support.
- Automatic rate limiting: short randomized pauses every 100 rows and a 30-second pause every 1000 rows.
- Optional include-replies switch to skip reply threads entirely.
- The injected UI lives in a **Shadow DOM**, so it does not alter the original YouTube layout or styling.

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions` (or `edge://extensions`) in your browser.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select this project folder.
5. Open any YouTube video page; the collapsed red button appears in the bottom-right corner.

> The extension uses same-origin YouTube requests together with your current browser session, so make sure you are signed in if the video requires it.

### Prebuilt releases

Every tagged release (and manual workflow run) publishes:

- `youtube-comments-<version>.zip` — extract it and use **Load unpacked** (the most reliable install path).
- `youtube-comments-<version>.crx` — CRX3 signed with the project's release key.
- `SHA256SUMS.txt` — checksums for both artifacts.

Chrome may refuse off-store CRX installs on Windows/macOS; the ZIP plus **Load unpacked** always works. On Chromium/Linux, or with an enterprise policy that allows off-store extensions, drag the CRX into `chrome://extensions` with Developer mode enabled.

### Releasing a new version

Bump `version` in `manifest.json`, commit, then push a tag such as `v1.6.1` (or run the **Build and release CRX** workflow manually). The workflow requires the `CRX_PRIVATE_KEY` repository secret containing the PEM private key that signs the CRX. Keep that key stable: the extension ID is derived from it.

## Usage

1. Navigate to a video, for example `https://www.youtube.com/watch?v=dQw4w9WgXcQ`.
2. Click the red floating button to expand the panel.
3. Optionally toggle replies, black-and-white printing, and choose an export sort order. The crawl itself uses "Newest first" to maximize completeness.
4. Click the `Start & Export` button.
5. Optionally use `Pause` / `Continue` while it runs.
6. Once finished, stopped, or failed, the CSV and HTML files are downloaded automatically. Open the HTML and click `Print` to print.

The panel stays collapsed by default and only occupies a 48x48 px circle, so watching is unaffected.

## Output format

**CSV:** UTF-8 with BOM. One row per top-level comment or reply. The localized (Chinese) headers map to:

| Field | Meaning |
| --- | --- |
| type | `comment` for top-level comments, `reply` for replies |
| comment ID | YouTube comment ID (stable fallback when absent) |
| parent ID | Empty for top-level comments, immediate parent ID for replies |
| author | Display name |
| content | Comment text |
| time | Absolute `YYYY-MM-DD HH:mm:ss`, approximated from relative text |
| likes | Like text as shown by YouTube |
| snapshot time | When this crawl started |

**HTML:** video title, channel name, exact video publish date/time, snapshot time, video description, link to the original video, total count, and every top-level comment with replies nested as blockquotes. Replies whose parent is missing are still exported in a fallback block. The black-and-white switch only changes the printed output; the on-screen report keeps its normal colored reading style. Every report includes `@media print` rules and a Print button. All user-supplied text is HTML-escaped.

Downloaded filenames include the video title, video ID and date, plus a localized comments label, and are sanitized for the filesystem.

## Project structure

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension configuration (Manifest V3, content script, permissions). |
| `content.js` | All page logic: UI, Innertube requests, pause/resume, sorting, CSV and HTML generation. |
| `popup.html` / `popup.css` / `popup.js` | Toolbar popup with instructions (popup-only styles are **not** injected into video pages). |
| `AGENTS.md` | Contributor and agent guidelines for versioning, documentation, and commits. |
| `.opencode/skills/youtube-comments-ui/SKILL.md` | Reusable UI design and interaction skill for the panel and popup. |
| `icons/` | Extension icons for 16/48/128 px slots. |
| `FEATURES.md` / `FEATURES.zh.md` | Full English/Chinese feature specification. |
| `README.zh.md` | Chinese version of this README. |

## How it works

1. The content script fetches the current watch page HTML and extracts `ytInitialData`, `ytInitialPlayerResponse`, `INNERTUBE_API_KEY` and `INNERTUBE_CONTEXT`.
2. It locates the `comment-item-section` continuation token in `ytInitialData`, then reads the comment header for the reported total and the sort menu, and continues with the "Newest first" token.
3. It posts each continuation token to `https://www.youtube.com/youtubei/v1/next` and collects `commentThreadRenderer` items plus the next-page token.
4. YouTube splits modern comment responses in two: the thread item carries a `commentViewModel.commentViewModel` reference (`commentId` / `commentKey`), while the real text, author, time and likes live in `frameworkUpdates.entityBatchUpdate.mutations` (`payload.commentEntityPayload`). The extension joins them by `commentKey` / `commentId`.
5. Reply threads are expanded through their own continuation tokens, recursing into nested `commentThreadRenderer` items when present.

## Notes

- Crawling uses YouTube's public Innertube endpoints with the current page's session. Respect the platform's rate limits and terms of service.
- Large comment sections can take a while; the built-in pauses are intentional.
- YouTube returns comment publish time only as relative text and may localize it by account settings. The extension converts English and Chinese relative times to absolute dates using the crawl time; video publish time is exact (`publishDate` from `ytInitialPlayerResponse`).
- No data is uploaded anywhere: everything runs in your browser and is saved to the Downloads folder.

## Authors

- John — author
- Kilo — co-author
