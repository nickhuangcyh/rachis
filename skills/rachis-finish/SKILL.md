---
name: rachis-finish
description: Closes a Rachis task. Verifies the WIP card's task checklist and the tests, syncs the Living Specs against the branch's changes (moving durable decisions from the card into specs), regenerates specs/index.json, deletes .ai/wip/<task-id>.md, and outputs a closing summary with a suggested commit message and PR description. Use when the user says a task is done, wants to wrap up, close, or finish a task, prepare a PR for it, or says "rachis finish".
---

# rachis-finish — Close Out & Clean Up

**Language:** Reply and write spec content and summaries in the user's language. Keep the section headings, frontmatter keys and enum values in English.

## Helper script

This skill ships `scripts/rachis-tool.mjs` (Node 18+, zero dependencies). Resolve the path **relative to the directory containing this SKILL.md**, not relative to the user's project:

```bash
node "<skill-dir>/scripts/rachis-tool.mjs" <status|index|diff> --root "<project-root>" [--base <git-ref>]
```

- `<skill-dir>` is the folder this SKILL.md was loaded from. Most CLIs state it when the skill loads (e.g. "Base directory for this skill: …"); use that. Otherwise find it: `find . .claude .agents ~/.claude ~/.agents -path '*rachis-finish/scripts/rachis-tool.mjs' 2>/dev/null | head -1`.
- `<project-root>` is where `specs/` and `.ai/` live. Usually that's `git rev-parse --show-toplevel`.
- Output is JSON on stdout. A non-zero exit means: read stderr and report it.

## Steps

### 1. Lock the task
Run `status`. Use the task the user named. If there's only one, confirm it. If there are several, ask which. If there are none (a Small change), skip to step 3 and close out with only the spec sync and the summary.

### 2. Verify completion
- Read `.ai/wip/<id>.md`. Check `tasks_done` against `tasks_total` and the acceptance criteria in section 1.
- Run the project's tests: find the command (`package.json` scripts, `Makefile`, `pyproject.toml`, `go test ./...`, CI config, etc.), or ask. If they already ran green after the last change, saying so is enough.
- If tasks are unchecked or tests fail, list them plainly and ask: fix first, or force-close anyway? Record a forced close in the summary.

### 3. Sync the Living Specs
If the `rachis-sync` skill is installed you may follow it; otherwise apply this procedure.

1. Run `index` and relay any warnings.
2. Find the base: `git symbolic-ref --short refs/remotes/origin/HEAD` (e.g. `origin/main`), falling back to `main`, then `master`. Run `diff --base <base>` so committed branch work counts too. On the default branch itself with no base difference, run plain `diff`.
3. **Harvest durable knowledge from the card** before it disappears. Long-lived "why" decisions from sections 3 and 5 go into the relevant spec's `## 4. Key Decisions`. New or changed invariants go into `## 2. Invariants`. Contract changes go into `## 3. External Contracts` as file pointers. Transient notes (step lists, debugging logs) are dropped.
4. For each `drift_candidates` entry, read `git diff <base>...HEAD -- <matched_files>` (plus working-tree changes) and decide:
   - **No update**: refactor or bug fix with no change to boundaries, invariants, contracts, or decisions. Say so in one line.
   - **Update**: propose the minimal edit, show it, and apply it after confirmation.
5. For `synced_specs`, check quickly that the spec edits match the code.
6. For `uncovered_files`, stay quiet unless a core business module with no spec changed meaningfully. Then offer once to draft a first spec from `references/living-spec-template.md`.
7. If any spec changed, run `index` again.

**Living Spec discipline:** aim for 80–120 lines at most (if it's longer, split it or cut detail). Never include internal function/class/private method names, step-by-step algorithms, pasted code, full schemas, or full type definitions; use file-path pointers instead. Specs describe the present: rewrite in place and delete what's no longer true.

### 4. Delete the card
- Delete `.ai/wip/<id>.md`. If `.ai/wip/` is now empty, remove the empty directory too (git doesn't track empty dirs).
- Don't commit unless the user asks. Mention that the deletion should go in the same commit/PR as the work.

### 5. Report
Output a short closing summary:

- **Task**: id and title; completed or force-closed (and why).
- **Tests**: the command and the result.
- **Living Specs**: each spec created or updated (path + a one-line reason), and the specs checked that needed no change.
- **Suggested commit message** (Conventional Commits style, e.g. `feat(reports): export report as CSV`).
- **Suggested PR description**: Why (problem), What (changes), Spec impact, Tests, Follow-ups (open questions from the card that are still unresolved).
