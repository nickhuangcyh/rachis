# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- README translations: 繁體中文, 简体中文, 日本語, 한국어, Español, Português (BR), Français, Deutsch (`docs/i18n/`), with a language switcher.
- `npm run i18n:check` (`scripts/check-i18n.mjs`): keeps translations structurally in sync with `README.md` and warns when one is outdated.
- GitHub Actions CI on pushes to `main` (Node 18/20/22 × Linux/macOS/Windows).
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue and pull request templates.

## [0.1.0] - 2026-11-30

### Added

- Five agent skills in standard `SKILL.md` format, installable with `npx skills add nickhuangcyh/rachis`:
  - `rachis-grill`: standalone requirement/design interrogator.
  - `rachis-start`: single entry point that triages work into **Small** or **Large** and creates WIP cards.
  - `rachis-next`: lists in-flight WIP cards (independent of branch) and advances one a stage.
  - `rachis-sync`: maps changed files to Living Specs and judges drift from the real `git diff`.
  - `rachis-finish`: verifies tasks and tests, syncs specs, deletes the card and drafts the commit/PR summary.
- `rachis-tool.mjs`, a zero-dependency Node.js 18+ script with `index`, `diff` and `status` commands and JSON output.
- Living Spec and WIP card templates.
- `scripts/sync-dist.mjs` to keep each skill self-contained, plus a `node:test` suite.

[Unreleased]: https://github.com/nickhuangcyh/rachis/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/nickhuangcyh/rachis/releases/tag/v0.1.0
