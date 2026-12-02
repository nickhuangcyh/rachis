# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Grill questions use a fixed lettered format: A is the recommended option, marked `(recommended)` with a one-line reason, followed by B and C as real alternatives (C is skipped rather than padded), and D is always "Other (type your own answer)". When a multiple-choice tool such as `AskUserQuestion` is available, the question is asked through it instead. Applies to `rachis-grill`, `rachis-start` and `rachis-next`.

### Fixed

- Stage 1 no longer completes without asking the user. `rachis-grill` treats its recommended defaults as options to offer, not answers to adopt, stops only once the user has confirmed, and lists unconfirmed defaults as assumptions under Open questions. `rachis-start` runs at least one confirmation round on the Large path (a level stated in the prompt skips only triage) and asks before marking section 1 `(Done)`, matching `rachis-next`.
- `rachis-next` no longer marks a thin stage `(Done)`. The card is the source of truth: everything said in chat about a stage must already be in its section. Before asking for confirmation, the skill re-checks the section against the stage's "Done when" items and reports where the card covers each one. 2-tech now requires a verification for each risk and, on greenfield work, the stack choice with its rationale. The WIP template's section 2 hints list Approach, Impact and Risks.

## [0.4.0] - 2026-12-02

### Added

- `rachis-tool diff --base auto` resolves the default branch (`origin/HEAD`, then `main`, then `master`); `rachis-finish` and `rachis-sync` use it instead of resolving the branch themselves.
- `diff --task` reports `task_card_changed`, so a requirements-only edit to the WIP card no longer looks like "no changes". `rachis-sync` and `rachis-finish` call it out.
- `rachis-start` documents switching levels (Small ↔ Large, including dropping a card when a Large task turns out Small) and, on a cold start, offers once to draft a first spec for a core module. It now ships `references/living-spec-template.md`.
- `rachis-next` offers lite planning: stages 2–4 in one pass with one confirmation when the design is obvious.

### Changed

- README: non-interactive install command, restart the AI CLI after installing, commit `.agents/` and `skills-lock.json`, manual copy as a fallback, and where `rachis-tool.mjs` lives. The generated `specs/README.md` points to the real script path.
- `rachis-tool` version is now `0.4.0`.

### Fixed

- `audit` no longer hides unreviewed commits while a spec has uncommitted edits. The review point stays at the last committed version (`anchor_state: "uncommitted"`) until the edit is committed.
- A second spec review on the same day now creates a new review point: skills write `reviewed` as a local timestamp (`YYYY-MM-DDTHH:MM`), so the bump is always a real edit. Date-only values remain valid.
- A fresh WIP card no longer reports `tasks_total: 1`: the template's section 4 placeholder is no longer a checkbox.
- `rachis-tool` rejects options a subcommand doesn't use (e.g. `status --base`) and empty values (`--base=`) with exit code 2, instead of silently ignoring them.
- A missing `git` executable is reported as `git executable not found on PATH` instead of `not a git work tree`.
- Typing a skill name as a subcommand (e.g. `finish`) points to the matching skill.

## [0.3.0] - 2026-12-01

### Added

- Living Specs gain an optional `reviewed: YYYY-MM-DD` frontmatter date. Skills update it on every sync verdict, including "no change needed", so each check leaves a commit behind that marks the spec's review point.
- `rachis-tool audit [--spec <id>,...]` reports each spec's health: `unreviewed_commits` (commits that changed the spec's `scope` after the spec was last touched, capped at 30), `dead_globs` (scope globs that match no file), `dead_pointers` (inline-code file paths in the spec body that no longer exist), and `health` (`ok`, `stale` or `broken`). It catches drift that was merged without a sync, on any branch.
- `index` also writes `specs/README.md`, a human-readable map of every spec grouped by type. A hand-written `specs/README.md` is never overwritten.
- New skill `rachis-explain`: a read-only, spec-anchored walkthrough of a module for humans, ending with a "Spec check" of any spec/code mismatch.
- `rachis-sync` gains an audit mode ("audit specs") and repairs dead globs and file pointers.

### Changed

- `rachis-start`: Small work starts right away instead of waiting for the triage to be confirmed, and ends with an inline spec check, so no separate `rachis-sync` call is needed. Large work still waits.
- `rachis-sync` and `rachis-finish` judge each spec against the current diff plus the commits since its last review, and record the verdict in `reviewed`.
- `rachis-start` and `rachis-next` run `audit` on the specs they load and treat a stale or broken spec as a hint to verify against the code.
- `index` output adds `readme_path` and `readme_updated`, and its `specs` entries add `reviewed`. `specs/index.json` itself is unchanged, and `diff` ignores `specs/README.md`.
- `rachis-tool` version is now `0.3.0`.

## [0.2.0] - 2026-11-30

### Added

- WIP cards gain optional `state` (`active` | `paused`), `branches` and `scope` frontmatter keys. Older cards keep working.
- `status` sorts cards active first, then by last activity (git-aware), and reports `current_branch`, `suggested`, and per card `last_activity`, `idle_days`, `stale` (idle more than 14 days) and `on_current_branch`.
- `status --all-refs` lists `ids_elsewhere`: card ids that exist only on other local or remote branches.
- `diff --task <id>` limits drift detection to a card's `scope` globs and reports the rest as `out_of_task_files`.
- `rachis-next` proposes a default card (current branch, then most recent), and can pause or resume cards.
- `rachis-finish` syncs specs against the task's own changes, and can abandon a task.
- `rachis-start` checks other branches for id collisions and records the starting branch.
- README translations: 繁體中文, 简体中文, 日本語, 한국어, Español, Português (BR), Français, Deutsch (`docs/i18n/`), with a language switcher.
- `npm run i18n:check` (`scripts/check-i18n.mjs`): keeps translations structurally in sync with `README.md` and warns when one is outdated.
- GitHub Actions CI on pushes to `main` (Node 18/20/22 × Linux/macOS/Windows).
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue and pull request templates.

### Changed

- `status` sorts cards by activity instead of by id. `rachis-tool` version is now `0.2.0`.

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

[Unreleased]: https://github.com/nickhuangcyh/rachis/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/nickhuangcyh/rachis/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/nickhuangcyh/rachis/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/nickhuangcyh/rachis/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/nickhuangcyh/rachis/releases/tag/v0.1.0
