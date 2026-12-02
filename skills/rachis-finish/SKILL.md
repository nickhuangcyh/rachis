---
name: rachis-finish
description: Closes a Rachis task. Verifies the WIP card's task checklist and the tests, syncs the Living Specs against this task's changes on the branch (moving durable decisions from the card into specs and recording each verdict in the spec's `reviewed` date), regenerates specs/index.json, deletes .ai/wip/<task-id>.md, and outputs a closing summary with a suggested commit message and PR description. Also abandons a task that won't be done. Use when the user says a task is done, wants to wrap up, close, finish, drop or abandon a task, prepare a PR for it, or says "rachis finish".
---

# rachis-finish — Close Out & Clean Up

**Language:** Reply and write spec content and summaries in the user's language. Keep the section headings, frontmatter keys and enum values in English.

## Helper script

This skill ships `scripts/rachis-tool.mjs` (Node 18+, zero dependencies). Resolve the path **relative to the directory containing this SKILL.md**, not relative to the user's project:

```bash
node "<skill-dir>/scripts/rachis-tool.mjs" <status|index|diff|audit> --root "<project-root>" [--base <git-ref>] [--task <id>] [--spec <id>[,<id>...]]
```

- `<skill-dir>` is the folder this SKILL.md was loaded from. Most CLIs state it when the skill loads (e.g. "Base directory for this skill: …"); use that. Otherwise find it: `find . .claude .agents ~/.claude ~/.agents -path '*rachis-finish/scripts/rachis-tool.mjs' 2>/dev/null | head -1`.
- `<project-root>` is where `specs/` and `.ai/` live. Usually that's `git rev-parse --show-toplevel`.
- Output is JSON on stdout. A non-zero exit means: read stderr and report it.

## Steps

### 1. Lock the task
Run `status`. Use the task the user named. Otherwise propose `suggested` (the active card on the current branch, else the most recently touched one) and wait for confirmation; if there are several, show the list. If there are none (a Small change), skip to step 3 and close out with only the spec sync and the summary.

If the user wants to **drop / abandon** the task rather than finish it, follow "Abandoning a task" below instead of steps 2–5.

### 2. Verify completion
- Read `.ai/wip/<id>.md`. Check `tasks_done` against `tasks_total` and the acceptance criteria in section 1.
- Run the project's tests: find the command (`package.json` scripts, `Makefile`, `pyproject.toml`, `go test ./...`, CI config, etc.), or ask. If they already ran green after the last change, saying so is enough.
- If tasks are unchecked or tests fail, list them plainly and ask: fix first, or force-close anyway? Record a forced close in the summary.

### 3. Sync the Living Specs
If the `rachis-sync` skill is installed you may follow it; otherwise apply this procedure.

1. Run `index` and relay any warnings.
2. Run `diff --base auto --task <id>`: `--base auto` resolves the default branch (`origin/HEAD`, then `main`, then `master`) so committed branch work counts too, limited to the card's `scope` globs. If it warns that no default branch was found, the diff covers the working tree only; ask for the base if the branch has commits of its own. Files in `out_of_task_files` belong to other work on this branch (often another WIP card): don't sync specs for them here; list them in one line so nothing is silently skipped, and if some clearly belong to this task, widen the card's `scope` and re-run. If the result warns the card has no `scope`, the diff covers every change on the branch: fill in `scope` first when other tasks share the branch (or when `out_of_task_files` would otherwise be meaningless because other work is mixed in). If `task_card_changed` is `true` while `drift_candidates` and `synced_specs` are empty, the card's requirements changed without matching code changes: check the acceptance criteria against the code before closing.
3. Run `audit --spec <ids>` for the specs in `drift_candidates`, `synced_specs` and the card's `related_specs`. Note each spec's `unreviewed_commits` (scope changes committed after the spec was last touched, possibly by other work) and its `dead_globs` / `dead_pointers`.
4. **Harvest durable knowledge from the card** before it disappears. Long-lived "why" decisions from sections 3 and 5 go into the relevant spec's `## 4. Key Decisions`. New or changed invariants go into `## 2. Invariants`. Contract changes go into `## 3. External Contracts` as file pointers. Transient notes (step lists, debugging logs) are dropped.
5. For each `drift_candidates` entry (and each `synced_specs` entry, to check the edit matches the code), read `git diff <base>...HEAD -- <matched_files>` (plus working-tree changes) and the spec's unreviewed commits (`git diff <anchor> HEAD -- <files>`; skim `git log --stat` first when there are many). Then decide:
   - **No update**: refactor or bug fix with no change to boundaries, invariants, contracts, or decisions. Set the spec's `reviewed` frontmatter to the current local time (`YYYY-MM-DDTHH:MM`) directly (metadata, no confirmation needed) and say so in one line.
   - **Update**: propose the minimal edit, including the `reviewed` bump, show it, and apply it after confirmation.
   A bump means everything since the spec's last review was checked. If the unreviewed commits were too many to check, don't bump; report how many remain and suggest `audit specs` later.
6. For `dead_globs` and `dead_pointers` on those specs, propose the minimal fix (point at where the code moved, or drop it) and apply after confirmation.
7. For `uncovered_files`, stay quiet unless a core business module with no spec changed meaningfully. Then offer once to draft a first spec from `references/living-spec-template.md` (with `reviewed` set to the current local time).
8. If any spec changed, run `index` again.

**Living Spec discipline:** aim for 80–120 lines at most (if it's longer, split it or cut detail). Never include internal function/class/private method names, step-by-step algorithms, pasted code, full schemas, or full type definitions; use file-path pointers instead, written as inline code relative to the project root. Specs describe the present: rewrite in place and delete what's no longer true.

### 4. Delete the card
- Delete `.ai/wip/<id>.md`. If `.ai/wip/` is now empty, remove the empty directory too (git doesn't track empty dirs).
- Don't commit unless the user asks. Mention that the deletion and the spec edits (including `reviewed` bumps) should go in the same commit/PR as the work: that commit becomes each spec's new review point.

### 5. Report
Output a short closing summary:

- **Task**: id and title; completed or force-closed (and why).
- **Tests**: the command and the result.
- **Living Specs**: each spec created or updated (path + a one-line reason), the specs checked that needed no change (`reviewed` bumped), and any spec left with unreviewed commits.
- **Suggested commit message** (Conventional Commits style, e.g. `feat(reports): export report as CSV`).
- **Suggested PR description**: Why (problem), What (changes), Spec impact, Tests, Follow-ups (open questions from the card that are still unresolved).

## Abandoning a task
For work that won't be finished (superseded, dropped, or idle past the point of return):
1. Confirm the task and ask for a one-line reason.
2. Skim sections 1–3 and 5 of the card. If a durable decision is worth keeping anyway (e.g. "we ruled out X because Y"), propose adding it to the relevant spec's `## 4. Key Decisions` and apply it only after confirmation. Otherwise touch no specs.
3. Code already written for the task is the user's call (keep, revert, or move to another branch). Point at it, but don't revert anything yourself.
4. Delete the card as in step 4.
5. Report: task id and title, **abandoned** with the reason, any spec edits. Suggest a commit message like `chore(wip): drop <id> (<reason>)`.
