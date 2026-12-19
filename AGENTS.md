# Agent Guidelines

## Versioning

- `manifest.json` is the single source of truth for the extension version.
- Never hardcode the version anywhere else (for example in logs or UI strings). Read it at runtime with `chrome.runtime.getManifest().version`.
- When releasing a change, bump `version` in `manifest.json` only.

## Documentation

- Every new feature or bug fix must be documented in both `FEATURES.md` and `FEATURES.zh.md`.
- Keep the English and Chinese feature docs in sync, including control panel behavior, UI changes, and export formatting.
- Update `README.md` and `README.zh.md` as well when the change affects installation, usage, output format, or user-facing behavior.
- Add completed work to the acceptance checklist in the feature docs when applicable.
- Keep documentation organized: use consistent hierarchical section numbering, keep the table of contents and section order up to date, avoid duplicated or stale statements, and update the README project structure when files are added or renamed.

## Commits

- Commit every change; do not leave finished work uncommitted.
- Make exactly one focused commit per topic, feature, or fix. Split unrelated changes into separate commits.
- Keep commits focused and describe both the implementation and any documentation/version updates.
- Do not add co-author trailers unless explicitly requested.
