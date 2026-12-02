# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

**English** · [繁體中文](docs/i18n/README.zh-TW.md) · [简体中文](docs/i18n/README.zh-CN.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Español](docs/i18n/README.es.md) · [Português (BR)](docs/i18n/README.pt-BR.md) · [Français](docs/i18n/README.fr.md) · [Deutsch](docs/i18n/README.de.md)

> **Rachis** — *The lightweight living spine for AI-driven codebases.*
>
> A feather flies not because it is heavy, but because of its rachis. Keep your specs paper-thin, let code and tests hold the truth, and ship without spec drift.

Rachis is a small suite of **agent skills** (standard `SKILL.md` format, installable with `npx skills`) plus a **zero-dependency Node.js script**. Together they give engineering teams a lightweight, spec-aware AI development workflow that works on **existing, long-lived codebases (brownfield)**, not just greenfield demos.

It works with any AI coding CLI that supports agent skills: Claude Code, Codex, Gemini CLI, Kiro, and others.

---

## Quick start

Requirements: **Node.js 18+** and **git**. Nothing else; the script has zero npm dependencies.

```bash
# Install all six skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Non-interactive (CI, or an agent running the install): accept the defaults
npx -y skills add nickhuangcyh/rachis -y

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

Then, in your AI coding CLI:

```text
> rachis start: add CSV export to the monthly report page
```

After installing, restart (or reload) your AI CLI session so it picks up the new skills. A project install writes `.agents/skills/rachis-*` and `skills-lock.json`: commit both so teammates get the same skills. Can't run `npx`, or your agent's sandbox can't write there? Every `skills/rachis-*` folder in this repo is self-contained, so copying the ones you want into your agent's skills directory works too.

There's no init step and no config. `specs/` and `.ai/wip/` appear the first time they're needed. Not sure whether your change is Small or Large? You don't have to decide: `rachis start` proposes a level and you confirm or override it.

## Everyday commands

Just talk to your agent. These phrases trigger the skills:

| You want to… | Say |
| :--- | :--- |
| Start new work | `rachis start: <what you want>` |
| Continue a task in flight | `rachis next` (or `rachis next <task>`) |
| Park a task for later | `pause <task>` |
| Check whether specs drifted from the code | `rachis sync` |
| Wrap up a task and prepare the PR | `rachis finish` |
| Drop a task you won't do | `rachis finish`, then say you're abandoning it |
| Find specs that drifted while nobody was looking | `audit specs` |
| Understand a module without reading it all | `rachis explain <module or question>` |
| Sharpen a fuzzy idea or ticket | `grill me: <idea>` |

## Typical workflows

### Small: a hotfix

```text
you    > rachis start: login page shows a stale error after a successful retry
agent  > Triage: Small — one component in src/auth/, no contract or invariant change. Say "large" any time to switch.
         (fixes the bug, adds a regression test, runs the tests)
         Spec check: auth — bug fix restoring documented behavior, no spec change (reviewed → 2026-12-01).
```

No WIP card, no ceremony, no second command. The spec check runs inline, and the `reviewed` bump records that someone looked.

### Large: a feature across several sessions

```text
you    > rachis start: let users export any report as CSV
agent  > Triage: Large — new capability across reports/ and storage/, adds a job type.
you    > go
agent  > Created .ai/wip/add-export-csv.md (stage 1-requirements).
         Two questions first:
         1. Max export size? Over ~50k rows I'd stream to object storage and email a link (recommended) …
         2. Should exports respect the viewer's column-level permissions, or the report owner's? …
         … (one or two rounds) …
         Requirements recorded. Continue to technical analysis?

  — next day, maybe a teammate, maybe another branch —

you    > rachis next
agent  > In flight: ★ add-export-csv (2-tech, 0/0), fix-oauth-retry (5-implement, 3/5).
         Continue add-export-csv (on this branch, touched yesterday)? Or name another.
you    > yes
agent  > (analyzes the code, records impact points and risks) … Advance to 3-design?
  …
you    > rachis finish
agent  > All 6 tasks done, tests green. Spec sync against origin/main:
           reports → updated: new invariant "exports never include columns the viewer can't see"
           storage → no change needed (internal helper only; reviewed → 2026-12-01)
         Deleted .ai/wip/add-export-csv.md.
         Suggested commit: feat(reports): export reports as CSV …
```

### Catching drift that slipped through

Not every change goes through Rachis. Someone fixes a bug directly, a teammate edits by hand, another tool touches the code. `audit` finds those changes later:

```text
you    > audit specs
agent  > 2 of 9 specs need attention:
           billing  stale   6 unreviewed commits since 2026-09-14
           auth     broken  scope glob src/session/** matches nothing (code moved to src/identity/)
         Review billing first?
you    > yes
agent  > (reads the 6 commits) billing → updated: refunds now go through the ledger API (new contract pointer).
         reviewed → 2026-12-01. Commit it with your next change, or on its own.
```

### Several tasks on one branch

`.ai/wip/` holds one file per task, so you can run `rachis next` and pick any of them. A branch can carry a feature plus a related fix, and a task can outlive the branch it started on. Since cards are committed, hand-off is just `git pull`, and PR reviewers can read the design context next to the code.

Each card records the branches it was worked on and, from stage 2 on, a `scope` of code globs. `rachis next` uses the branch list only to propose a default (you still confirm), and `rachis finish` uses `scope` so it syncs specs for this task's changes only, not every change on the branch. Park a card with "pause `<task>`", or drop it with `rachis finish`. Cards idle for more than 14 days are flagged.

## How it works: three layers of truth

```text
your-project/
├── specs/                  # PERMANENT — paper-thin Living Specs, grown lazily
│   ├── index.json          #   generated for agents, never hand-edited
│   ├── README.md           #   generated map for humans, never hand-edited
│   ├── domains/            #   one module's capability boundary
│   │   └── auth.md
│   └── flows/              #   cross-module business flows
│       └── checkout.md
├── .ai/
│   └── wip/                # TEMPORARY — one card per Large task, committed for hand-off,
│       ├── fix-oauth-retry.md   deleted on finish
│       └── add-export-csv.md
└── src/ & tests/           # DETAIL — algorithms, schemas, types, behavior
```

| Layer | Lives in | Holds | Lifetime |
| :--- | :--- | :--- | :--- |
| **Detail truth** | `src/`, `tests/` | Algorithms, internal functions, full schemas and types | As long as the code |
| **Living Spec** | `specs/` | Current boundaries, invariants, external contracts, key decisions (why) | Permanent, updated in place |
| **Working memory** | `.ai/wip/<task-id>.md` | Requirements → tech analysis → design → tasks → implementation notes | Until `rachis-finish` |

Key design choices:

- **Lazy adoption.** No up-front scan of the whole project. When you touch a valuable module with no spec, `rachis-sync` gently asks whether it deserves its first Living Spec.
- **Shallow taxonomy, generated index.** There are only `specs/domains/` and `specs/flows/`. Each spec declares `scope` globs and a `summary` in its frontmatter. `specs/index.json` is generated, so the AI can find the right 1–2 specs cheaply, and `specs/README.md` is generated alongside it as a one-page map for humans.
- **Soft warnings, not hard gates.** When code changes but its spec doesn't, `rachis-sync` reads the real diff and tells you whether the spec actually needs an update. It never blocks a commit.
- **Reviews leave a trace.** Every sync verdict, even "no change needed", updates the spec's `reviewed` date. The commit that carries it becomes the spec's review point, and `audit` lists every later commit that changed the spec's scope. Drift that skipped Rachis shows up later instead of vanishing, and the agent knows when a spec is stale and has to be checked against the code before it's trusted.
- **Store only what code can't say; derive the rest on demand.** Specs hold boundaries, invariants, contracts and decisions. When a human needs the *how*, `rachis-explain` generates a walkthrough from the spec and the current code, and never saves it, so it can't go stale.

## The six skills

| Skill | Role | Ships the script? |
| :--- | :--- | :---: |
| **`rachis-grill`** | Standalone requirement/design interrogator. At most 2–3 critical questions per round, investigates the code before asking, surfaces contradictions, never adopts its own defaults without asking, and stops once you have confirmed. | — |
| **`rachis-start`** | Single entry point. Assesses the blast radius. **Small** starts right away (with tests) and ends with an inline spec check. **Large** waits for your OK, then creates a WIP card and runs requirements analysis. Override either one with a word. | ✓ |
| **`rachis-next`** | Lists all in-flight WIP cards (independent of branch), most recent first, and proposes the likeliest one: the card worked on in the current branch, else the most recently touched one. Loads only that card plus its related specs and advances it one stage. Can also pause a card. | ✓ |
| **`rachis-sync`** | Regenerates the index and map, maps changed files to specs, and judges drift from the real `git diff` plus any commits since the spec's last review: either "no spec change needed" or a minimal edit proposal, recorded in the spec's `reviewed` date. Repairs dead globs and pointers. Offers first specs for valuable uncovered modules. On `audit specs`, lists every stale or broken spec and catches them up one at a time. | ✓ |
| **`rachis-finish`** | Verifies the checklist and tests, syncs the specs against this task's changes only (moving durable decisions from the card into the spec), deletes the card, and drafts the commit/PR summary. Can also abandon a task. | ✓ |
| **`rachis-explain`** | Read-only walkthrough for humans. Starts from the module's spec, checks with `audit` whether the spec can be trusted, reads the code, and explains purpose, entry points, main flow, invariants with their tests, and key decisions. Ends with a **Spec check** listing any spec/code mismatch. Never writes files. | ✓ |

Large tasks move through five stages, each recorded in its WIP card:

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Living Spec discipline

A Living Spec is **paper-thin on purpose**. The rules, enforced by `rachis-sync` and `rachis-finish`:

- **80–120 lines, soft limit.** Longer means implementation detail leaked in, or the domain should be split.
- **Forbidden:** internal function/class/private method names, step-by-step algorithms or control flow, pasted code, full DB schemas or full type definitions. Point to files instead (`src/auth/types.ts`).
- **Present tense only.** Rewrite in place; delete what's no longer true. History lives in git.
- **Invariants should be tested.** Each invariant ideally names the test that guards it.
- **Pointers are checkable.** Write file pointers as inline code relative to the project root. `audit` flags pointers and `scope` globs that no longer match any file.
- **`reviewed` records the last check.** Skills set it to the local time (`YYYY-MM-DDTHH:MM`) on every sync verdict, so a second review on the same day is still a real edit. A date-only value is still accepted. Don't bump it by hand without actually checking the code.

```markdown
---
id: auth
type: domain          # domain | flow
summary: "Authenticates users and manages sessions and lockout."
scope:
  - "src/auth/**"
  - "src/middleware/require-auth.*"
reviewed: 2026-11-30
---

# Auth

## 1. Purpose & Boundaries
- **Owns**: login, session lifecycle, lockout policy
- **Does NOT own**: authorization rules (→ `permissions`), user profiles (→ `users`)

## 2. Invariants
- 5 consecutive failed logins lock the account for 15 minutes. — `tests/auth/lockout.test.ts`

## 3. External Contracts
- **Code pointers**: `src/auth/routes.ts`, `src/auth/types.ts`
- **Events / Integration**: emits `user.locked`

## 4. Key Decisions (Why / ADR)
- **Server-side sessions over JWT**: instant revocation was required for lockout.
```

`scope` globs are **anchored at the project root**: `src/auth/**` matches files at any depth under `src/auth/`, `*.ts` matches root-level files only, `**/*.ts` matches anywhere, `?` matches one character, and a trailing `/` means `/**`.

Section headings, frontmatter keys and enum values stay in English, because the script reads them. Everything else is written in your team's language; the skills reply in whatever language you use.

## Why another spec workflow?

| Tool | Approach | Strengths | What Rachis addresses |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | Engineering habits as skills (e.g. `grill-me`) | Very low adoption cost, pick-and-choose, great requirement alignment | No system-level long-term memory; no architectural source of truth as the project grows |
| [`github/spec-kit`](https://github.com/github/spec-kit) | Heavy spec pipeline (`specs/NNN-feature/` + strict gates) | Rigorous 0→1 process with explicit review gates | Heavy ceremony even for small changes; `1 branch = 1 feature`; feature folders pile up and rot once shipped |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | Dual tracks (`specs/` + `changes/` + `changes/archive/`) | Delta-based spec evolution for brownfield | Relies on purely textual semantic comparison with no deterministic guardrails; specs tend to bloat and drift from code |

Rachis targets four concrete pains:

1. **No more rotting feature folders.** Tickets are short-lived; system capabilities (domains and flows) are long-lived. Specs are organized by capability and updated in place, never piled up by date or number.
2. **No heavy process for small changes.** One entry point triages work into just two levels, `Small` and `Large`.
3. **Not bound to git branches.** One branch can carry several in-flight tasks; advance any of them, in any order, in any session.
4. **Less spec–code drift.** Code and tests hold the implementation truth. Markdown shrinks to a paper-thin *Living Spec*, kept aligned by a deterministic script plus an LLM judgement step, with a review trail that makes a skipped sync visible later.

## Trade-offs (by design)

- **Discipline over enforcement.** Drift detection is a soft warning, not a CI gate. Staying in sync depends on running `rachis-sync` / `rachis-finish` (or a Small `rachis-start`, which syncs inline) before PRs. What gets skipped doesn't disappear, though: `audit` lists it whenever you look, and `rachis-start` / `rachis-next` flag a stale spec when they load it. An optional CI gate mode may come later.
- **Path-level mapping.** `scope` uses file-path globs, not AST analysis: it works for any language and needs no dependencies, but it can't tell a refactor from a behavior change on its own. That judgement is left to the LLM reading the real `git diff` in `rachis-sync`.
- **Thin by design.** Rachis won't generate exhaustive documentation. If you need full API references, generate them from code.

## The script: `rachis-tool.mjs`

The skills call it for you, but you can run it directly too: there is no copy at your project root, so use the one inside any installed skill folder. It needs Node 18+, ESM and zero dependencies. Output is always JSON on stdout; errors go to stderr with a non-zero exit code.

```bash
# rachis-tool.mjs ships in every skill folder, e.g. .agents/skills/rachis-sync/scripts/rachis-tool.mjs
node rachis-tool.mjs index  [--root <dir>]                              # regenerate specs/index.json + specs/README.md
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>|auto] [--task <id>]  # map changes → specs
node rachis-tool.mjs audit  [--root <dir>] [--spec <id>[,<id>...]]       # spec health: unreviewed commits, dead refs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** combines the working tree, staged and untracked changes, plus `<ref>...HEAD` when `--base` is given. `--base auto` picks the default branch (`origin/HEAD`, then `main`, then `master`) and warns if there is none. It handles fresh repos with no commits, renames (both paths count), non-ASCII file names, and `--root` pointing to a package inside a monorepo. It always evaluates against a fresh in-memory index and reports `index_stale` if the file on disk is outdated. With `--task <id>`, only changes matching that WIP card's `scope` globs are mapped; the rest are listed in `out_of_task_files`, and `task_card_changed` tells you whether the card itself was edited (a requirements change with no code change yet).
Options a subcommand doesn't use (e.g. `status --base`) and empty values (`--base=`) are rejected with exit code 2.

<details>
<summary>Example output</summary>

```json
{
  "base": "main",
  "task": null,
  "has_commits": true,
  "specs_exist": true,
  "index_stale": false,
  "changed_files": ["src/auth/login.ts", "src/utils/date.ts"],
  "drift_candidates": [
    { "id": "auth", "spec_path": "specs/domains/auth.md", "matched_files": ["src/auth/login.ts"] }
  ],
  "synced_specs": [],
  "uncovered_files": ["src/utils/date.ts"],
  "changed_specs": [],
  "out_of_task_files": []
}
```

</details>

**`audit`** checks each spec's health. The spec's review point is the last commit that touched the spec file (an uncommitted edit is reported as `anchor_state: "uncommitted"`, but the review point stays at the last committed version until it is committed, so unreviewed commits never disappear). `unreviewed_commits` lists the later commits that changed a file in the spec's `scope`, newest first and capped at 30 (`truncated` tells you when there are more). This works on any branch, including `main` after a merge. `dead_globs` are `scope` globs that match no tracked or untracked file, and `dead_pointers` are inline-code file paths in the spec body that don't exist. Each spec gets a `health` of `ok`, `stale` (unreviewed commits) or `broken` (dead references). `--spec` limits the check to the given ids.

<details>
<summary>Example output</summary>

```json
{
  "has_commits": true,
  "specs_exist": true,
  "counts": { "ok": 0, "stale": 1, "broken": 0 },
  "specs": [
    {
      "id": "auth",
      "spec_path": "specs/domains/auth.md",
      "health": "stale",
      "reviewed": "2026-10-02",
      "anchor": "c14e5c11f4a5",
      "anchor_date": "2026-10-02T09:12:44+08:00",
      "anchor_state": "committed",
      "unreviewed_count": 1,
      "unreviewed_commits": [
        {
          "sha": "c0efe7b0972b",
          "date": "2026-11-18T14:05:40+08:00",
          "subject": "fix: unlock after password reset",
          "files": ["src/auth/lockout.ts"]
        }
      ],
      "truncated": false,
      "dead_globs": [],
      "dead_pointers": []
    }
  ]
}
```

</details>

**`status`** reads `.ai/wip/*.md` frontmatter and counts the checkboxes under `## 4. Task Breakdown`. Cards are sorted active first, then by `last_activity` (file time if the card has uncommitted changes, else its last commit time). `suggested` is the active card on the current branch, else the most recent active one. `--all-refs` adds `ids_elsewhere`: card ids that only exist on other local or remote branches.

<details>
<summary>Example output</summary>

```json
{
  "count": 1,
  "current_branch": "feat/export",
  "suggested": "add-export-csv",
  "tasks": [
    {
      "id": "add-export-csv",
      "title": "Export report as CSV",
      "stage": "5-implement",
      "state": "active",
      "related_specs": ["reports"],
      "branches": ["feat/export"],
      "scope": ["src/reports/**", "src/storage/export.*"],
      "updated_at": "2026-11-30",
      "last_activity": "2026-11-30T09:12:44.000Z",
      "idle_days": 0,
      "stale": false,
      "on_current_branch": true,
      "path": ".ai/wip/add-export-csv.md",
      "tasks_done": 4,
      "tasks_total": 6
    }
  ]
}
```

</details>

**`index`** writes `specs/index.json` sorted by `id`, without timestamps, and rewrites it only when the content changes. Teammates running it never produce noisy diffs. It also writes `specs/README.md`, a map of every spec grouped into domains and flows, which GitHub shows when you open `specs/`. Neither file includes `reviewed`, so confirming a spec only touches the spec itself. A hand-written `specs/README.md` is left alone, with a warning.

## The name

**Rachis** (`/ˈreɪ.kɪs/`, *RAY-kis*) means both the **spine** in anatomy and the **central shaft of a feather**.

- **Like a feather's rachis**, it is thin and light, yet it is the load-bearing axis that holds the whole structure together. Compare that with traditional spec documents that only ever get thicker.
- **Like a spine**, it is flexible (not bound to branches, grows incrementally) and it has nerves: `git diff` lets it sense when code and specs fall out of sync.

## Contributing

Contributions are welcome, including new translations. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md). Development setup, tests and the repository layout are covered there too. To report a vulnerability, see [SECURITY.md](SECURITY.md). Release notes live in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
