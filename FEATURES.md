# YouTube Comments Downloader — Feature Specification

This document consolidates every requirement implemented in this project. It is the English source of truth; the Chinese counterpart lives in `FEATURES.zh.md`.

## Contents

1. [Overview](#1-overview)
2. [Authors](#2-authors)
3. [Core capabilities](#3-core-capabilities)
4. [Output formats](#4-output-formats)
5. [Ordering](#5-ordering)
6. [Control panel](#6-control-panel)
7. [Reliability and safety](#7-reliability-and-safety)
8. [Known limitations](#8-known-limitations)
9. [Acceptance checklist](#9-acceptance-checklist)

## 1. Overview

A Chrome/Edge Manifest V3 extension that exports comments and replies from a YouTube watch page into a CSV file and a self-contained HTML report. Everything runs locally in the browser, using the logged-in YouTube session.

## 2. Authors

- John — author
- Kilo — co-author

## 3. Core capabilities

### 3.1 Video detection

- Detect the video ID from `https://www.youtube.com/watch?v=<id>`.
- Work on videos opened directly or through YouTube's SPA navigation (the URL is re-read on every start).
- If the page is not a watch page or has comments disabled, report a clear error instead of producing an empty file.

### 3.2 Comment crawling

- Read `ytInitialData`, `INNERTUBE_API_KEY`, `INNERTUBE_CONTEXT` and `INNERTUBE_CLIENT_VERSION` from the watch page.
- Locate the `comment-item-section` continuation token.
- Page through `https://www.youtube.com/youtubei/v1/next?key=<key>` until the continuation chain ends.
- Support both legacy and current response layouts:
  - Legacy `commentRenderer` objects.
  - Current `commentViewModel` objects whose text/author/time/likes live in `frameworkUpdates.entityBatchUpdate.mutations[].payload.commentEntityPayload`.
  - Entity lookups by `entityKey`, `payload.key`, `commentId`, and URL-decoded variants.
- Follow continuation tokens found in `continuationEndpoint`, `button.buttonRenderer.command`, legacy `continuations`, and `continuationContents`.

### 3.3 Total count and complete ordering

- Parse the page-reported total from `commentsHeaderRenderer.countText` or `commentsEntryPointHeaderRenderer.commentCount` (supports `1,234`, `1.2K`, and ten-thousand/hundred-million suffixes).
- Show progress as downloaded / reported total in the panel.
- Read the sort menu (`sortMenu.sortFilterSubMenuRenderer.subMenuItems`) and automatically continue with the "Newest first" token, because "Top comments" ordering may omit comments.
- Log a warning when the exported count is lower than the reported total, naming possible causes.

### 3.4 Nested replies

- Expand replies for every top-level comment when "include replies" is enabled.
- Recurse through reply-level `commentThreadRenderer` items so replies to replies are downloaded at any practical depth.
- Guard recursion with a depth limit and a shared visited-token set.
- Attach every reply to its immediate parent ID, not only to the top-level thread.
- Render the resulting parent/child hierarchy in HTML with nested blockquotes.
- Replies whose parent is missing are still exported in a fallback block instead of being dropped.

### 3.5 Author, content and time

- Author display name, comment text and like text are taken from the joined entity payload with inline fallbacks.
- Comment time is converted from YouTube's relative text (for example "2 days ago" or the Chinese equivalent) into `YYYY-MM-DD HH:mm:ss` using the crawl time as reference.
- Comment timestamps are therefore approximate: YouTube's public comment API does not expose absolute comment timestamps.
- Video publish time is exact and comes from `publishDate` in `ytInitialPlayerResponse`.

### 3.6 Video metadata and description

- Export the video title, channel name, exact publish date/time and video description.
- Description is taken from `videoDetails.shortDescription`, falling back to `attributedDescription` or the legacy description renderer.
- The HTML report shows the description directly below the title.

### 3.7 Snapshot timestamp

- Record the moment the crawl starts.
- Include it in the CSV as a dedicated snapshot-time column on every row.
- Include it in the HTML header metadata as `Snapshot: YYYY-MM-DD HH:mm:ss`.
- This makes historical exports self-describing.

## 4. Output formats

### 4.1 CSV

- UTF-8 with BOM so Excel and Numbers open it correctly.
- One row per top-level comment or reply.
- Columns cover type, comment ID, parent ID, author, content, time, likes and snapshot time.
- Header labels are localized in Chinese; the values for `type` are `comment` and `reply`.
- Content and author fields are quoted with embedded quotes escaped.

### 4.2 HTML

- Self-contained single file: no external CSS, JS or images required.
- Header contains title, channel, exact publish time, snapshot time, original video link and total row count.
- Video description block below the title.
- Top-level comments are cards; replies are nested blockquotes at arbitrary depth.
- All user-supplied text is HTML-escaped.
- A floating Print button calls `window.print()` and is hidden while printing.
- Always includes `@media print` rules: white background, hidden Print button, `break-inside: avoid` for cards, and `@page` margins.
- Optional black-and-white mode switches printed text and borders to black and removes shadows only when printing; the on-screen reading style stays colored.

### 4.3 Filenames

- Filenames include the video title, video ID and date.
- Unsafe filesystem characters are replaced.
- Long titles are truncated from the middle.

## 5. Ordering

A sort selector in the control panel applies at export time:

- Most likes first (default): descending by parsed like count.
- Newest first: descending by comment time.
- Oldest first: ascending by comment time.
- Fewest likes: ascending by parsed like count.
- Raw API order: the order returned by the API.

Sorting preserves the hierarchy: top-level comments and each reply group are sorted, and parents always precede their children. Like counts such as `1.2K`, `3M` and locale-specific ten-thousand or hundred-million suffixes are parsed into numbers.

## 6. Control panel

- Shadow-DOM panel fixed to the lower-right corner; does not affect YouTube styles.
- Opaque solid backgrounds on the panel, header, body and toolbar popup, so page elements never show through behind the UI.
- Collapsed 48x48 circular button by default; expands on click.
- Live downloaded count, status and timestamped log.
- `Start & Export` button, `Pause` / `Continue` button, `Include replies` checkbox, `Black & white` checkbox and sort selector.
- Automatic rate limiting: short randomized pause every 100 rows, 30-second pause every 1000 rows; both can be interrupted by pause/stop.
- Downloads CSV and HTML automatically on completion, manual stop or fatal error after partial data.

## 7. Reliability and safety

- Same-origin requests reuse the current browser session; no cookies are exported.
- No data leaves the browser; files are written to the Downloads folder.
- Duplicate comments are de-duplicated by comment ID, with stable fallback IDs when an ID is missing.
- Malformed or missing entities do not abort the whole crawl; partial data is still exported.

## 8. Known limitations

- Comment timestamps are approximations derived from relative text; exact comment timestamps are not available from YouTube's public comment API.
- YouTube may cap top-level "top comments" pagination on large videos.
- If YouTube returns reply threads without any continuation token, those replies cannot be fetched.
- The extension UI is in English by default; CSV headers and the comment filename suffix remain Chinese.

## 9. Acceptance checklist

- [x] Detect the current video and refuse non-video pages.
- [x] Download top-level comments with modern and legacy schemas.
- [x] Download replies, including nested reply threads.
- [x] Link replies to the correct immediate parent.
- [x] Convert relative comment times to absolute date/time.
- [x] Export video channel, exact publish time and description.
- [x] Include a crawl snapshot timestamp in CSV and HTML.
- [x] Sort exports by time or likes.
- [x] Produce print-friendly and black-and-white HTML.
- [x] Pause, resume and rate-limit during crawling.
- [x] Keep the extension UI isolated with Shadow DOM and its backgrounds opaque.
- [x] Read the displayed extension version from `manifest.json` at runtime.
