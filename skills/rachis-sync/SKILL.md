---
name: rachis-sync
description: Keeps thin Living Specs (specs/**/*.md) aligned with the code. Regenerates specs/index.json and the specs/README.md map, maps changed files to specs via their scope globs, judges from the real git diff (plus any commits since the spec was last reviewed) whether each touched spec actually needs an update (pure refactors and small fixes do not), records the verdict in the spec's `reviewed` date, proposes minimal edits, repairs dead globs and file pointers, and gently offers a first spec for valuable uncovered modules. Also audits spec health on request. Use after any code change, before committing or opening a PR, when the user mentions spec drift, specs being out of date, "sync specs", "rachis sync", "audit specs", "spec health", or "rachis audit".
---

# rachis-sync — Spec ↔ Code Alignment (soft check)

This is a **soft** check. It never blocks a commit. Its job is to keep specs truthful with the smallest possible edits, and to stay quiet when nothing meaningful changed.

**Language:** Reply and write spec content in the user's language (or the language the existing spec uses). Keep the section headings, frontmatter keys and `type` values in English.

## Helper script

This skill ships `scripts/rachis-tool.mjs` (Node 18+, zero dependencies). Resolve the path **relative to the directory containing this SKILL.md**, not relative to the user's project:

```bash
node "<skill-dir>/scripts/rachis-tool.mjs" index --root "<project-root>"
node "<skill-dir>/scripts/rachis-tool.mjs" diff  --root "<project-root>" [--base <git-ref>] [--task <id>]
node "<skill-dir>/scripts/rachis-tool.mjs" audit --root "<project-root>" [--spec <id>[,<id>...]]
```

- `<skill-dir>` is the folder this SKILL.md was loaded from. Most CLIs state it when the skill loads (e.g. "Base directory for this skill: …"); use that. Otherwise find it: `find . .claude .agents ~/.claude ~/.agents -path '*rachis-sync/scripts/rachis-tool.mjs' 2>/dev/null | head -1`.
- `<project-root>` is where `specs/` and `.ai/` live. Usually that's `git rev-parse --show-toplevel`.
- Output is JSON on stdout. A non-zero exit means: read stderr and report it.

## The review anchor

Each spec has a `reviewed` frontmatter timestamp. **Every verdict updates it to the current local time (`YYYY-MM-DDTHH:MM`), including "no change needed".** That makes a check a real edit to the spec file, even when the spec was already reviewed earlier the same day (an older date-only `YYYY-MM-DD` value is still valid; replace it with the full timestamp on the next bump). An uncommitted bump is not a review point yet: until it is committed, `audit` reports `anchor_state: uncommitted` and still lists the commits since the last committed review. Once committed, it becomes the spec's review point: `audit` lists every later commit that changed a file in the spec's `scope` as unreviewed.

So a bump means "everything since the last review was checked": the current diff **and** the spec's `unreviewed_commits`. If you couldn't check all of it, don't bump. Say how many commits are still unreviewed instead.

## Steps

### 1. Refresh the index
Run `index`. It writes `specs/index.json` (for agents) and `specs/README.md` (a map for humans). Relay any `warnings` briefly (duplicate ids, missing frontmatter, specs over 120 lines, a hand-written `specs/README.md` that was left alone). Both generated files must **never** be edited by hand.

### 2. Collect the changes
Choose the comparison:
- The user named a base → `diff --base <ref>`.
- The user wants to check only one WIP task's changes → add `--task <id>`. It limits the result to the card's `scope` globs and lists everything else under `out_of_task_files`.
- Otherwise run `diff` (working tree + staged + untracked). If `changed_files` is empty but the branch has commits of its own, or the user is preparing a PR, re-run with `--base auto` (the default branch: `origin/HEAD`, then `main`, then `master`).

The result contains:
- `drift_candidates`: code in a spec's `scope` changed, but the spec file didn't.
- `synced_specs`: both the code and the spec changed. Still check quickly that the spec edit matches the code.
- `uncovered_files`: changed code that no spec covers.
- `changed_specs`: spec files edited in this change.
- `index_stale`: true if `specs/index.json` was out of date (step 1 already fixed it).

With `--task`, `task_card_changed: true` means the WIP card itself was edited. If that is the only change (requirements moved, code not yet), say so instead of "No spec impact": the specs listed in the card's `related_specs` may need the new requirement once the code follows, and `rachis-next` should reopen the affected stage.

If everything is empty, say "No spec impact" and stop. If the user wanted a general health check instead, switch to **Audit mode** below.

### 3. Check the touched specs' history
Run `audit --spec <ids>` for the ids in `drift_candidates` and `synced_specs`. For each spec it reports:
- `unreviewed_commits` / `unreviewed_count`: earlier commits that changed the spec's scope after the spec was last touched. They may predate this change (someone edited the code without syncing). `truncated` means more exist than are listed.
- `dead_globs`: `scope` globs that match no file anymore (the module moved or was deleted).
- `dead_pointers`: file pointers in the spec body that no longer exist.
- `health`: `ok`, `stale` (unreviewed commits) or `broken` (dead references).

### 4. Judge each spec
For each spec from steps 2–3, review the current diff **plus** its `unreviewed_commits`:
- Current changes: `git diff [<base>...HEAD | HEAD] -- <matched_files>`. For untracked files, read the file itself.
- Unreviewed commits: `git diff <anchor> HEAD -- <files>` (the `anchor` field). When there are many, skim `git log --stat <anchor>..HEAD -- <files>` first, then read the diffs where a boundary, contract or invariant may have moved.

Then decide:

- **No update needed**: pure refactor, rename of internals, performance work, or a bug fix that restores the documented behavior. Nothing changes in responsibility boundaries, invariants, external contracts, or key decisions. Set `reviewed` to the current local time (`YYYY-MM-DDTHH:MM`) **directly**, without asking (it's metadata, not content), and report it in one line, e.g. *"auth: internal refactor only — no spec change needed (reviewed → 2026-12-01)."*
- **Update needed**: the change alters a responsibility boundary (Owns / Does NOT own), adds/changes/removes an invariant, changes an external contract (API, event, schema, public type pointer), or embodies a new key decision. Propose the **smallest possible diff** to the spec, including the `reviewed` bump, show it, and apply it only after the user confirms. If they decline, leave `reviewed` alone so the spec stays flagged.

Add the `reviewed` key right after `scope` if the spec doesn't have it yet. Report every spec in a compact list: `spec id → verdict → one-line reason`. Remind the user to commit spec edits together with the code; that commit is the new review point.

### 5. Repair dead references
For `dead_globs` and `dead_pointers` on the specs you judged, find where the code went (`git log --diff-filter=R --name-status -- <old path>` or a quick search) and propose the minimal fix: point the glob or pointer at the new location, or drop it if the code is gone. Apply after confirmation.

### 6. Handle uncovered files (lazy adoption)
Be quiet by default. Skip tests, docs, configs, lockfiles, generated files, scripts, and one-off small fixes without comment. Only when the changes cluster in a **core module with real business rules and no spec**, ask once and gently:
*"`src/billing/` has no Living Spec yet, and this change touches its core rules. Want me to draft a first ~40–80 line spec for it? (Fine to skip.)"*
- On yes: create `specs/domains/<id>.md` (or `specs/flows/<id>.md` for a cross-module flow) from `references/living-spec-template.md`, capture only what is true now, and set `reviewed` to the current local time.
- If a new file obviously belongs to an existing spec's module but falls outside its `scope`, propose widening that spec's `scope` globs instead.

### 7. Re-index
If any spec was created or edited, run `index` again and confirm that `specs/index.json` / `specs/README.md` were updated (a `reviewed` bump alone changes neither).

## Audit mode

Use this when the user asks about spec health ("audit specs", "spec health", "rachis audit", "which specs are stale?"). It catches drift from changes that never went through Rachis: direct edits, teammates, other tools.

1. Run `audit` (all specs). If every spec is `ok`, say so in one line and stop.
2. Otherwise show a compact table: `id | health | unreviewed commits | dead refs | reviewed`. Sort it `broken` first, then `stale`, then by `unreviewed_count` (highest first).
3. Offer to review the worst spec first. Catching up a long-neglected spec can be a lot of reading, so go **one spec at a time** and continue only if the user wants. For each spec: steps 4–5, then the `reviewed` bump.
4. Re-index if anything changed (step 7).

## Living Spec discipline (enforce on every edit)
- **Size**: aim for 80–120 lines at most. If an edit would push a spec past 120 lines, either cut implementation detail or propose splitting the domain.
- **Forbidden**: internal function, class or private method names and signatures; step-by-step algorithms or control flow; pasted code, full DB schemas, or full type definitions. Use file-path pointers instead (e.g. `src/auth/types.ts`), written as inline code relative to the project root so `audit` can verify them.
- **Allowed content**: purpose and boundaries, invariants (ideally each one backed by a test), external contracts as pointers, and key decisions (why A over B).
- **Structure**: keep the frontmatter (`id`, `type`, `summary`, `scope`, `reviewed`) and the four numbered sections from `references/living-spec-template.md`. `scope` globs are anchored at the project root: `src/auth/**` matches any depth, `*.ts` matches the root only, `**/*.ts` matches anywhere.
- Edit in place. Specs describe the **present**: delete statements that are no longer true instead of appending history.
