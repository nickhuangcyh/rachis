---
name: rachis-start
description: Single entry point for starting new work in a Rachis-managed repo (specs/ Living Specs + .ai/wip/ task cards). Assesses the blast radius and triages the request as Small (implement right away with tests, then a quick inline spec sync; no paperwork) or Large (create a .ai/wip/<task-id>.md card and run requirements analysis). Use when the user starts, begins, or kicks off a feature, bug fix, refactor, or ticket whose scope or design is not already obvious, says "rachis start", or describes new work that has no WIP card yet. Skip it for trivial, fully specified edits (rename a variable, add a log line, wrap a call in try/catch, write a test for a named function) and just do those directly. To continue an existing WIP card, use rachis-next instead.
---

# rachis-start — Single Entry Point & Triage

**Language:** Reply and write WIP cards and specs in the user's language. Keep headings, frontmatter keys and `stage` values in English (the helper script parses them).

## Helper script

This skill ships `scripts/rachis-tool.mjs` (Node 18+, zero dependencies). Resolve the path **relative to the directory containing this SKILL.md**, not relative to the user's project:

```bash
node "<skill-dir>/scripts/rachis-tool.mjs" <status|index|diff|audit> --root "<project-root>" [--all-refs] [--spec <id>[,<id>...]]
```

- `<skill-dir>` is the folder this SKILL.md was loaded from. Most CLIs state it when the skill loads (e.g. "Base directory for this skill: …"); use that. Otherwise find it: `find . .claude .agents ~/.claude ~/.agents -path '*rachis-start/scripts/rachis-tool.mjs' 2>/dev/null | head -1`.
- `<project-root>` is where `specs/` and `.ai/` live (or will live). Usually that's `git rev-parse --show-toplevel`.
- Output is JSON on stdout. A non-zero exit means: read stderr, report it, and continue without the script if that's reasonable.

## Steps

### 1. Load context (cheap)
- Run `status --all-refs` to see the in-flight WIP cards, including `ids_elsewhere` (cards that only exist on other local or remote branches). If the request matches an existing card, say so and suggest `rachis-next` instead of starting a duplicate. If it matches a card on another branch, name the branch so the user can merge or check it out instead.
- Run `index` and read the `specs` list (ids, summaries, scopes). If `exists` is `false`, the project has no Living Specs yet. That is a normal lazy-adoption cold start: don't treat it as an error and don't propose a full-project spec scan.
- Load at most the 1–2 Living Specs whose `scope` or `summary` match the request.
- Run `audit --spec <ids>` for those specs. If one is `stale` (commits changed its scope since it was last reviewed) or `broken` (dead globs or file pointers), say so in one line, e.g. *"`auth` spec: 4 unreviewed commits since 2026-10-02 — treating it as a hint and checking the code."* Then verify its claims against the code instead of trusting them. Don't repair the spec yet: that happens in the spec sync at the end (4a step 4 for Small, `rachis-finish` for Large).

### 2. Assess the blast radius
Read the user's request. If needed, skim the directly relevant code (entry points, the modules named in matching specs). Determine:
- the modules/specs touched,
- whether the work changes any external contract (API, events, DB schema, public types), invariant or responsibility boundary,
- whether it needs design decisions or spans more than one sitting/person.

### 3. Propose a triage level
State the level, a one-line reason, and how to override it. Triage is the user's call: they know the deadlines, the team context, and how much ceremony they want, none of which the code reveals. If the user already stated the level ("small fix: …", "treat this as large"), take it as given and skip the question. If you disagree strongly, say why in one line, then follow their choice.

- **Small** → don't wait: announce it and start right away with 4a, e.g. *"Triage: **Small** — one component in `src/auth/`, no contract change. Say "large" any time to switch."* A round trip to confirm a small fix costs more than the fix. If the user says "large" mid-way, stop and switch to 4b.
- **Large**, or you genuinely can't tell → stop and wait for the user's reply before writing any code or files. Large work creates a WIP card and starts with questions, so a wrong call is expensive.

| Level | Typical signals |
| :--- | :--- |
| **Small** | Hotfix, single-point change, local refactor, copy/config tweak. One module; no contract, data-model or invariant change; obvious design. |
| **Large** | New capability; crosses modules or specs; changes a data model, public API/event, or invariant; real design choices; multi-session or hand-off likely. |

Example (Large): *"Triage: **Large** — this adds a new export pipeline across `reports` and `storage` and changes the job schema. Reply "small" to override."*

### 4a. Small path
1. Restate the scope in 1–2 sentences, plus what you will *not* touch.
2. Implement the change, add or adjust tests, and run the relevant tests.
3. If the scope grows mid-way (contract/invariant change, second module), stop and offer to escalate to Large.
4. **Quick spec sync**, inline, so the user doesn't need a second command. Run `diff`. If `drift_candidates` and `synced_specs` are empty, say nothing about specs. Otherwise follow `rachis-sync` steps 3–5 if it's installed; if not, for each spec, read it alongside the diff and its `unreviewed_commits` (run `audit --spec` for any spec step 1 didn't cover):
   - No boundary, invariant, contract or decision changed → set the spec's `reviewed` frontmatter to the current local time (`YYYY-MM-DDTHH:MM`) directly and report one line (*"auth: bug fix restoring documented behavior — no spec change (reviewed → 2026-12-01)."*).
   - Something did change → propose the minimal spec edit plus the `reviewed` bump and apply it after confirmation.
   - Bump only when everything since the spec's last review was checked. If the spec has more unreviewed commits than you can check now, leave `reviewed` alone and suggest `audit specs` later.
   Run `index` if a spec's content changed. Remind the user to commit spec edits together with the code. No WIP card is created.
5. **Cold start**: if the project has no Living Specs yet (`specs_exist` is `false`) or the change landed in `uncovered_files` inside a core business module, offer **once**, in one line, to draft a first spec for that module from `references/living-spec-template.md` (*"No spec covers `src/auth/` yet — want a ~40-line spec for it?"*). Skip the offer for glue code, config, and tests. On yes, capture only what is true now and set `reviewed` to the current local time.

### Switching levels
- **Small → Large** (scope grew mid-way): stop, say why in one line, keep the work done so far, and continue with 4b. Seed the card's sections 1–2 with what you already know instead of asking again.
- **Large → Small before the card exists**: just continue with 4a.
- **Large → Small after the card exists** (the user says "small", or the planning turned out trivial): keep any code already written. If the card holds a durable decision worth keeping, note it for the spec sync in 4a step 4. Then delete `.ai/wip/<id>.md` (and an empty `.ai/wip/`), say so in one line, and finish with 4a steps 2–4. A Small change never leaves a card behind, so `status` won't keep listing it.

### 4b. Large path
1. **Choose a task id**: a short kebab-case slug describing the outcome (`add-export-csv`, `fix-oauth-retry`, ≤ 40 chars). The id is taken if it appears in `tasks` or `ids_elsewhere` from step 1 (a teammate may have the same card on another branch, and the two would collide on merge); then append `-2`, `-3`, ... `ids_elsewhere` only sees fetched refs, so it's worth a `git fetch` first in a shared repo.
2. **Create** `.ai/wip/<id>.md` from `references/wip-template.md`:
   - Fill the frontmatter: `id`, `title`, `stage: 1-requirements`, `state: active`, `branches` (`[<current branch>]`, or `[]` if detached / not in git), `scope: []` (filled in stage 2), `related_specs` (the ids from step 1 whose scope covers the impacted code; `[]` if none), and `updated_at` (today, `YYYY-MM-DD`).
   - Remove the template's HTML comment. Keep the five section headings exactly (English, numbered). Section 1 is `(In Progress)`, the rest are `(Pending)`.
3. **Run stage 1 using the grill protocol.** If the `rachis-grill` skill is installed you may follow it; otherwise apply this compact version:
   - Investigate the code and specs before asking; never ask what you can look up.
   - Ask **at most 2–3** critical questions per round, each with lettered options: A is your recommended option marked `(recommended)` with a one-line reason, B (and C only if there is a real third alternative; don't pad), and D "Other (type your own answer)". The recommendation is an option you offer, not an answer you adopt: anything that changes what the user sees or does, or what an acceptance test checks, must be asked.
   - Wait for the user's answers before writing section 1 as settled. Even when nothing seems open, run at least one round: summarize your understanding and the assumptions you would make, and ask the user to confirm or correct them. A level stated in the prompt skips only the triage question, not this round.
   - Call out contradictory goals and force a trade-off.
   - Prioritize data consistency, failure/retry, concurrency, security, migration, and what must never happen.
   - Stop once the user has confirmed the problem, testable acceptance criteria, non-goals, and the relevant edge cases.
4. **Write section 1** with: Problem, Acceptance criteria, Non-goals, Edge cases & constraints, Open questions (list any unconfirmed assumption here, labeled as such, never inside the acceptance criteria). Summarize it in a few bullets and ask for confirmation **before** marking it `(Done)`, as `rachis-next` does for every stage. Then mark it `(Done)` and update `updated_at`. Leave `stage: 1-requirements` until the user agrees to move on.
5. **Ask** whether to proceed to stage 2 (Technical Analysis) now. If yes, continue as `rachis-next` would: set `stage: 2-tech`, mark section 2 `(In Progress)`, and do the work. Otherwise tell the user they can resume any time with `rachis-next` (on any branch, in any session, by any teammate, since the card is committed to git).

## Rules
- Never create a WIP card for Small work.
- Never scan or document the whole codebase up front. Specs grow only where work happens.
- The WIP card is a working document: keep it concise, with pointers to files rather than pasted code.
