---
name: rachis-explain
description: Read-only, spec-anchored code walkthrough for humans. Starts from the module's thin Living Spec (specs/), checks whether that spec can be trusted (rachis-tool audit), then reads the real code to explain purpose, entry points, main flow, invariants and the tests that guard them, and key decisions, ending with a "Spec check" that lists any spec/code mismatch it found. Never writes files; the explanation is generated fresh from the code each time, so it can't go stale. Use when the user asks to explain a module, feature or flow, asks "how does X work?", "where is X handled?", "walk me through X", wants onboarding to part of the codebase, or says "rachis explain".
---

# rachis-explain — Spec-Anchored Walkthrough (read-only)

Code and tests are the source of truth, but reading them cold is slow. This skill gives a human the fast path: the spec says *what and why*, the code says *how*. The skill reads both and explains them together. The output is generated on demand and never committed, so it can't drift.

**Language:** Reply in the user's language.

**Read-only:** never create, edit or delete files, not even specs. Mismatches you find are reported, and fixing them is `rachis-sync`'s job.

## Helper script

This skill ships `scripts/rachis-tool.mjs` (Node 18+, zero dependencies). Resolve the path **relative to the directory containing this SKILL.md**, not relative to the user's project:

```bash
node "<skill-dir>/scripts/rachis-tool.mjs" audit --root "<project-root>" [--spec <id>[,<id>...]]
```

- `<skill-dir>` is the folder this SKILL.md was loaded from. Most CLIs state it when the skill loads (e.g. "Base directory for this skill: …"); use that. Otherwise find it: `find . .claude .agents ~/.claude ~/.agents -path '*rachis-explain/scripts/rachis-tool.mjs' 2>/dev/null | head -1`.
- `<project-root>` is where `specs/` lives. Usually that's `git rev-parse --show-toplevel`.
- Output is JSON on stdout. A non-zero exit means: read stderr, mention it, and explain from the code alone.
- Don't run `index` here: it writes files. Read `specs/index.json` directly. If it's missing, list `specs/**/*.md` and read their frontmatter.

## Steps

### 1. Find the anchor
Match the user's question to 1–2 specs by `id`, `summary` and `scope` in `specs/index.json`. If the question names a file or directory, pick the spec whose `scope` covers it. A question about a cross-module journey usually maps to a `flow` spec plus its main `domain` spec.

No matching spec? Explain straight from the code (steps 3–4) and skip the spec-specific parts. At the end, add one line noting the module has no Living Spec yet (`rachis-sync` can draft one when the module next changes).

### 2. Decide how far to trust the spec
Run `audit --spec <ids>`:
- `ok` → use the spec as the outline and confirm its key claims against the code as you go.
- `stale` (`unreviewed_commits` changed the scope since the spec was last reviewed) → treat the spec as a hint. Look at those commits' subjects and files to see what may have moved, and check the code before repeating any claim.
- `broken` (`dead_globs` / `dead_pointers`) → the code moved. Find where it went before explaining.

Tell the user in one line when a spec isn't `ok`, so they calibrate too.

### 3. Read the code, guided by the spec
Follow the spec's pointers (section 3 code pointers, invariant test files) and its `scope`. Start at the entry points (routes, handlers, exported API, jobs, CLI commands), follow the main path one or two levels deep, and open the tests named next to invariants. Read only what the question needs; don't summarize every file in scope.

### 4. Explain
Use this shape, trimmed to what the question needs:

1. **Purpose**: one or two sentences, in plain words. What it owns and what it explicitly doesn't (from the spec's boundaries).
2. **Entry points & public surface**: file pointers (`src/auth/routes.ts`) with a phrase each.
3. **Main flow**: a short numbered walk through the path a request or event takes, with file pointers. For flows that cross three or more components, a small Mermaid sequence or flowchart diagram helps.
4. **Invariants**: the rules that must always hold, where each is enforced, and the test that guards it. Call out any invariant with no test.
5. **Key decisions & gotchas**: the *why* from the spec's Key Decisions, plus non-obvious traps you noticed in the code (ordering, caching, retries, side effects).
6. **Spec check**: every place where the spec and the code disagree. Examples: a claim the code contradicts, a contract or invariant visible in the code but missing from the spec, a dead pointer. One line each, with the evidence. If there are any, suggest `rachis-sync` to fix them. If there are none, say "Spec matches the code" in one line.

Keep pointers as `path` or `path:line`. Prefer concrete names from the code over abstractions, and keep the whole explanation scannable.

## Rules
- Never write files. If the user wants the explanation saved as a doc, point out that a saved copy starts drifting immediately. Suggest putting the durable parts (boundaries, invariants, decisions) into the Living Spec via `rachis-sync` and regenerating the rest on demand. Write a file only if they still insist, and outside `specs/`.
- Don't explain from the spec alone. Every claim you repeat should be one you saw in the code (or you say it's unverified).
- Answer the question asked. A narrow question ("where is the lockout counter reset?") gets a narrow answer plus the Spec check line, not the full template.
