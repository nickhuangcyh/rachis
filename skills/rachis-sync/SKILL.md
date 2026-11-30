---
name: rachis-sync
description: Keeps thin Living Specs (specs/**/*.md) aligned with the code. Regenerates specs/index.json, maps changed files to specs via their scope globs, judges from the real git diff whether each touched spec actually needs an update (pure refactors and small fixes do not), proposes minimal edits, and gently offers a first spec for valuable uncovered modules. Use after any code change, before committing or opening a PR, when the user mentions spec drift, specs being out of date, "sync specs", or "rachis sync".
---

# rachis-sync — Spec ↔ Code Alignment (soft check)

This is a **soft** check. It never blocks a commit. Its job is to keep specs truthful with the smallest possible edits, and to stay quiet when nothing meaningful changed.

**Language:** Reply and write spec content in the user's language (or the language the existing spec uses). Keep the section headings, frontmatter keys and `type` values in English.

## Helper script

This skill ships `scripts/rachis-tool.mjs` (Node 18+, zero dependencies). Resolve the path **relative to the directory containing this SKILL.md**, not relative to the user's project:

```bash
node "<skill-dir>/scripts/rachis-tool.mjs" index --root "<project-root>"
node "<skill-dir>/scripts/rachis-tool.mjs" diff  --root "<project-root>" [--base <git-ref>] [--task <id>]
```

- `<skill-dir>` is the folder this SKILL.md was loaded from. Most CLIs state it when the skill loads (e.g. "Base directory for this skill: …"); use that. Otherwise find it: `find . .claude .agents ~/.claude ~/.agents -path '*rachis-sync/scripts/rachis-tool.mjs' 2>/dev/null | head -1`.
- `<project-root>` is where `specs/` and `.ai/` live. Usually that's `git rev-parse --show-toplevel`.
- Output is JSON on stdout. A non-zero exit means: read stderr and report it.

## Steps

### 1. Refresh the index
Run `index`. Relay any `warnings` briefly (duplicate ids, missing frontmatter, specs over 120 lines). `specs/index.json` is generated and must **never** be edited by hand.

### 2. Collect the changes
Choose the comparison:
- The user named a base → `diff --base <ref>`.
- The user wants to check only one WIP task's changes → add `--task <id>`. It limits the result to the card's `scope` globs and lists everything else under `out_of_task_files`.
- Otherwise run `diff` (working tree + staged + untracked). If `changed_files` is empty but the branch has commits of its own, or the user is preparing a PR, re-run with `--base <default-branch>`.
- Find the default branch with `git symbolic-ref --short refs/remotes/origin/HEAD` (e.g. `origin/main`). Fall back to `main`, then `master`.

The result contains:
- `drift_candidates`: code in a spec's `scope` changed, but the spec file didn't.
- `synced_specs`: both the code and the spec changed. Still check quickly that the spec edit matches the code.
- `uncovered_files`: changed code that no spec covers.
- `changed_specs`: spec files edited in this change.
- `index_stale`: true if `specs/index.json` was out of date (step 1 already fixed it).

If everything is empty, say "No spec impact" and stop.

### 3. Judge each drift candidate
For each one, read the spec and the real diff: `git diff [<base>...HEAD | HEAD] -- <matched_files>`. For untracked files, read the file itself. Then decide:

- **No update needed**: pure refactor, rename of internals, performance work, or a bug fix that restores the documented behavior. Nothing changes in responsibility boundaries, invariants, external contracts, or key decisions. Say so explicitly in one line, e.g. *"auth: internal refactor only — no spec change needed."*
- **Update needed**: the change alters a responsibility boundary (Owns / Does NOT own), adds/changes/removes an invariant, changes an external contract (API, event, schema, public type pointer), or embodies a new key decision. Propose the **smallest possible diff** to the spec, show it, and apply it only after the user confirms.

Report every candidate in a compact list: `spec id → verdict → one-line reason`.

### 4. Handle uncovered files (lazy adoption)
Be quiet by default. Skip tests, docs, configs, lockfiles, generated files, scripts, and one-off small fixes without comment. Only when the changes cluster in a **core module with real business rules and no spec**, ask once and gently:
*"`src/billing/` has no Living Spec yet, and this change touches its core rules. Want me to draft a first ~40–80 line spec for it? (Fine to skip.)"*
- On yes: create `specs/domains/<id>.md` (or `specs/flows/<id>.md` for a cross-module flow) from `references/living-spec-template.md`, and capture only what is true now.
- If a new file obviously belongs to an existing spec's module but falls outside its `scope`, propose widening that spec's `scope` globs instead.

### 5. Re-index
If any spec was created or edited, run `index` again and confirm that `specs/index.json` was updated.

## Living Spec discipline (enforce on every edit)
- **Size**: aim for 80–120 lines at most. If an edit would push a spec past 120 lines, either cut implementation detail or propose splitting the domain.
- **Forbidden**: internal function, class or private method names and signatures; step-by-step algorithms or control flow; pasted code, full DB schemas, or full type definitions. Use file-path pointers instead (e.g. `src/auth/types.ts`).
- **Allowed content**: purpose and boundaries, invariants (ideally each one backed by a test), external contracts as pointers, and key decisions (why A over B).
- **Structure**: keep the frontmatter (`id`, `type`, `summary`, `scope`) and the four numbered sections from `references/living-spec-template.md`. `scope` globs are anchored at the project root: `src/auth/**` matches any depth, `*.ts` matches the root only, `**/*.ts` matches anywhere.
- Edit in place. Specs describe the **present**: delete statements that are no longer true instead of appending history.
