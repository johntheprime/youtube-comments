---
name: youtube-comments-ui
description: Applies the YouTube Comments Downloader UI design and interaction conventions for the in-page Shadow DOM control panel and toolbar popup. Use when changing panel layout, colors, typography, button states, expand/collapse behavior, log output, popup styling, or UI copy in this repository.
---

# YouTube Comments Downloader UI Design & Interaction

Use this skill when implementing, reviewing, or extending any UI in this extension. The goal is a compact, opaque, light-themed utility that stays visually isolated from YouTube.

## Source of Truth

- In-page panel styles, template, and interactions: `content.js`
- Toolbar popup markup and styles: `popup.html`, `popup.css`, `popup.js`
- Feature documentation to update with UI changes: `FEATURES.md`, `FEATURES.zh.md`

## Design Principles

- Keep the panel compact and anchored to the lower-right corner.
- Start collapsed as a 48x48 circular red button; expand only when the header is clicked.
- Use solid, opaque backgrounds everywhere. Never let YouTube page elements show through the panel or popup.
- Use YouTube red as the primary accent and a light neutral palette.
- Keep all panel styles inside the Shadow DOM `<style>`; never restyle the host page or inject popup styles into video pages.
- Keep UI labels in English by default.
- Use inline SVG only; no external images, icon fonts, or web fonts.
- Make state visible: count, status text, button text/disabled state, and timestamped logs should always reflect the current run.

## Design Tokens

### Colors

| Token | Value | Usage |
| --- | --- | --- |
| Brand red | `#ff0000` | Primary buttons, logo, title, collapsed button |
| Hover red | `#cc0000` | Start/Pause button hover |
| Continue amber | `#f59b15` | `Continue` button |
| Continue hover | `#db7611` | `Continue` button hover |
| Panel/body background | `#ffffff` | Host, crawler body, cards |
| Header background | `#f5f5f5` | Crawler header |
| Log background | `#fafafa` | Crawler log |
| Popup background | `#f9f9f9` | Popup `html` and `body` |
| Primary text | `#333333` | Default text |
| Secondary text | `#666666` | Stats, options, log text |
| Muted text | `#999999` | Toggle and log timestamps |
| Borders | `#e7e7e7`, `#eeeeee`, `#dddddd` | Host, header/log, select |
| Error log | `#ff4d4f` | `.log-error` |
| Warning log | `#faad14` | `.log-warning` |

### Shadows and Radii

- Expanded host shadow: `0 2px 10px rgba(0,0,0,0.1)`
- Collapsed host shadow: `0 2px 12px rgba(0,0,0,0.25)`
- Collapsed hover shadow: `0 4px 16px rgba(255,0,0,0.45)`
- Popup card shadow: `0 1px 3px rgba(0,0,0,0.1)`
- Panel radius: `8px`
- Collapsed host/header radius: `50%`
- Button, select, and log radius: `4px`
- Popup card radius: `8px`

### Typography

- Panel and popup font stack: `'Microsoft YaHei', sans-serif`
- Panel title: `16px`, bold, brand red
- Stats/options/log: `12px`, secondary text
- Buttons: `14px`
- Toggle arrow: `18px`, muted text
- Popup title: `20px`, brand red, centered
- Popup section title: `16px`, brand red
- Popup author block: `12px`, secondary text, centered

## Layout Specifications

### In-Page Panel

- Host: `position: fixed; bottom: 20px; right: 45px; z-index: 9999; width: 300px;`
- Host background must remain explicitly opaque (`#ffffff !important`) so page rules cannot override `:host`.
- Collapsed host: `width: 48px; height: 48px; border: none; border-radius: 50%;`
- Header: flex row, `justify-content: space-between`, `align-items: center`, `gap: 8px`, `padding: 10px 15px`, `cursor: pointer`
- Body: `padding: 15px`, hidden unless expanded, opaque white
- Stats: flex row, `justify-content: space-between`, `margin-bottom: 10px`
- Options: flex wrap, `gap: 8px`, `margin-bottom: 10px`
- Buttons row: flex, `gap: 10px`, `margin-bottom: 10px`; each button `flex: 1; padding: 8px 0;`
- Log: `max-height: 150px; overflow-y: auto; padding: 8px;`

### Toolbar Popup

- `html` and `body`: opaque `#f9f9f9`
- Body: `width: 400px; padding: 15px;`
- Cards (`.features`, `.instructions`, `.author`): white, `border-radius: 8px`, `padding: 15px`, `margin-top: 15px`

## Component Contract

The panel is created in `content.js` inside `#youtube-comment-downloader` with an open Shadow DOM.

| Selector / Class | Purpose |
| --- | --- |
| `.expanded` on host | Expanded panel state; toggled on host click |
| `.crawler-header` | Click target for expand/collapse |
| `.crawler-logo` | Inline YouTube-style SVG mark; `aria-hidden="true"` |
| `.crawler-title` | Panel title |
| `.crawler-toggle` | Arrow indicator; rotates 180 degrees when expanded |
| `.crawler-body` | Main controls container |
| `#crawled-count` | Live downloaded row count |
| `#crawler-status` | Current status text |
| `#include-replies` | Include replies checkbox, checked by default |
| `#print-friendly` | Black-and-white print checkbox |
| `#sort-order` | Export sort selector; default `likes` |
| `#start-crawl` | `Start & Export` primary button |
| `#pause-crawl` | `Pause` / `Continue` toggle button |
| `#crawler-log` | Scrollable timestamped log |
| `.log-entry`, `.log-time`, `.log-error`, `.log-warning` | Log entry styling hooks |

### Expand / Collapse Interaction

- Initial state: collapsed, status `Ready`, count `0`, `Start & Export` enabled, `Pause` disabled.
- Clicking `.crawler-header` toggles `.expanded` on the host container.
- Expanding shows `.crawler-body` with `crawlerFadeIn 0.18s ease` (`opacity 0 → 1`, `translateY(4px) → 0`).
- Expanded toggle arrow rotates 180 degrees over `0.3s`.
- Collapsed header becomes a red circle; title and toggle are hidden; logo becomes white at 26px.

### Crawl Controls and States

| Action / State | Required UI Behavior |
| --- | --- |
| Click `Start & Export` | Ignore if already crawling; disable Start and set text to `Downloading...`; enable Pause, reset to `Pause`; reset count to `0`; set status `Downloading...`; clear log and add version line from `chrome.runtime.getManifest().version` |
| Click `Pause` | Only while crawling; set status `Paused`; change button to `Continue` with `.btn-continue`; log `Download paused` |
| Click `Continue` | Set status `Downloading...`; change button back to `Pause` with `.btn-pause`; log `Resuming download...` |
| Rate-limit pause | Temporarily set status `Pausing...`, then restore `Downloading...` |
| Complete | Set status `Done`, re-enable Start (`Start & Export`), disable Pause, reset Pause text/classes |
| Stopped | Set status `Stopped`, reset buttons, log stop, export partial data if present |
| Error | Set status `Error`, reset buttons, add error log, export partial data if present |

- Disabled buttons use `opacity: 0.5; cursor: not-allowed;`.
- Button hover colors only apply when not disabled.
- Log entries prepend `[HH:MM:SS]` and auto-scroll to the bottom.

## Implementation Rules

1. Add or change panel styles only in the Shadow DOM `<style>` block in `content.js`.
2. Keep `.crawler-body` and host backgrounds explicitly opaque; do not use transparent or semi-transparent panel surfaces.
3. Reuse the existing palette, radii, shadows, spacing, and font sizes. Do not introduce gradients, dark mode, or a new accent color unless requested.
4. Name panel classes with the `.crawler-*` prefix and keep IDs unique to the panel.
5. Preserve collapsed-by-default behavior and single-click header toggling.
6. Reuse `.crawler-btn`, `.btn-start`, `.btn-pause`, and `.btn-continue` instead of ad-hoc button styles.
7. Keep the version log line sourced from the manifest; never hardcode a version.
8. Keep popup styling in `popup.css` only; popup rules must never be injected into watch pages.
9. Update both feature docs and the READMEs for user-facing UI changes, then make one focused commit for the change.

## Change Checklist

- [ ] Panel remains opaque in expanded and collapsed states.
- [ ] Shadow DOM isolation is preserved.
- [ ] Collapsed state is still the default and remains 48x48.
- [ ] Button text, classes, and disabled states match the current crawl state.
- [ ] Status, count, and logs update correctly for start, pause, continue, completion, stop, and error.
- [ ] Popup and panel stay visually consistent with the existing light palette.
- [ ] Feature docs and READMEs are updated if behavior or appearance changed.
