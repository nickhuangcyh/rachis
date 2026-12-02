---
name: rachis-next
description: Advances one in-flight Rachis task (.ai/wip/<task-id>.md) to its next stage - requirements, technical analysis, system design, task breakdown, implementation - independent of the current git branch. Lists all WIP cards most recent first, proposes the likeliest one (active card on the current branch, else the most recently touched), loads only that card and its related Living Specs, does the stage work, and updates the card after confirmation. Also pauses or resumes a card. Use when the user says "next", "continue", "resume", "what's next on <task>", "move <task> forward", "pause <task>", or wants to see in-flight tasks.
---

# rachis-next — Multi-Task Stage Advancer

**Language:** Reply and write card content in the user's language. Keep the section headings, frontmatter keys and `stage` values in English exactly as in the card (the helper script parses them).

## Helper script

This skill ships `scripts/rachis-tool.mjs` (Node 18+, zero dependencies). Resolve the path **relative to the directory containing this SKILL.md**, not relative to the user's project:

```bash
node "<skill-dir>/scripts/rachis-tool.mjs" status --root "<project-root>"
node "<skill-dir>/scripts/rachis-tool.mjs" audit  --root "<project-root>" --spec <id>[,<id>...]
```

- `<skill-dir>` is the folder this SKILL.md was loaded from. Most CLIs state it when the skill loads (e.g. "Base directory for this skill: …"); use that. Otherwise find it: `find . .claude .agents ~/.claude ~/.agents -path '*rachis-next/scripts/rachis-tool.mjs' 2>/dev/null | head -1`.
- `<project-root>` is where `specs/` and `.ai/` live. Usually that's `git rev-parse --show-toplevel`.
- Output is JSON on stdout. A non-zero exit means: read stderr and report it.

## Steps

### 1. List tasks
Run `status`. Tasks come sorted for you: active before paused, then most recent `last_activity` first. Show a compact table in that order: `id | title | stage | tasks_done/tasks_total | last activity`. Mark the `suggested` row (★), cards on `current_branch`, `paused` cards, and `stale` cards (idle more than 14 days).
- If `count` is 0, say there is nothing in flight and suggest `rachis-start`.
- If the script prints `warnings` (unknown stage/state, missing frontmatter, stale cards), mention them briefly. For a stale card, offer once: pause it, or abandon it with `rachis-finish`.

### 2. Pick exactly one task
- The user named one (by id or a fuzzy title) → use it.
- Otherwise, if `suggested` is set → propose it with its reason in one line, under the table, e.g. *"Continue ★ `add-export-csv` (2-tech; on `feat/export`, last touched 2 h ago)? Or name another."* A one-word reply is enough. The reason is either "on the current branch" (`on_current_branch`) or "most recently touched".
- `suggested` is `null` (every card is paused) → ask which one to resume.
- The branch only picks the *default*; it never binds a task. Never advance a task the user hasn't confirmed or named.

#### Pausing and resuming
- "Pause `<task>`" → set `state: paused` and `updated_at`, do no stage work, and stop. Paused cards are listed last and never suggested.
- Working on a `paused` card (the user picked it) → set `state: active` first.

### 3. Load minimal context
Read only `.ai/wip/<id>.md` and the Living Specs listed in its `related_specs` (look up their paths via `specs/index.json`). Read code only as the current stage requires.

If `related_specs` is not empty, run `audit --spec <related_specs>` (leave out ids that are missing from the index; `audit` rejects unknown ids, and the card's list needs fixing in that case). A `stale` spec (commits changed its scope since it was last reviewed) or a `broken` one (dead globs or file pointers) gets a one-line note, e.g. *"`reports` spec: 3 unreviewed commits — treating it as a hint and checking the code."* Then verify its claims against the code instead of trusting them. Repairing it is `rachis-finish`'s job (or `rachis-sync`'s).

If `current_branch` is not yet in the card's `branches` list, append it when you next write the card. This is what makes the card the default pick on this branch next time. (Cards without the `state`/`branches`/`scope` keys are older cards; add the keys when you first write them.)

### 4. Do the stage work
`stage` is the stage **currently being worked on**. Each section heading ends with `(Pending)`, `(In Progress)` or `(Done)`.
- If the section for the current `stage` is not `(Done)`, finish that section.
- If it is `(Done)`, move to the next stage: set `stage` to the next value, mark that section `(In Progress)`, and do its work. When the user asked to continue, resume, or advance this task, that request *is* the go-ahead, so don't ask "shall I advance?" first; an extra round-trip only slows them down. Ask first only if you picked the task yourself in step 2.
- Write your findings into the section as you go. The card is a shared working document, and a teammate resuming tomorrow should find the draft even if nobody has confirmed it yet.
- The card is the source of truth. Every choice, rationale, risk and verification you mention to the user for this stage must already be in the section. Your chat summary is drawn from the card and never says more than it does.

| Stage | Section | Work | Done when |
| :--- | :--- | :--- | :--- |
| `1-requirements` | 1. Requirements Analysis | Grill protocol: investigate first, ≤ 2–3 critical questions per round, each with lettered options (A = recommended, B/C = real alternatives with C skipped rather than padded, D = "Other (type your own answer)"), offer defaults as options rather than adopting them, surface contradictions (use `rachis-grill` if installed). | Problem, testable acceptance criteria, non-goals, and relevant edge cases are explicit and confirmed by the user; unconfirmed defaults are listed as assumptions. |
| `2-tech` | 2. Technical Analysis | Read the impacted code. List the impact points (file pointers), the existing patterns to reuse, and the risks (performance, security, migration, compatibility, concurrency), each with how it will be verified (a test or a manual check). Greenfield (no relevant code yet): instead of patterns to reuse, record the stack or approach chosen, why, and the planned module layout. Fix up `related_specs`. Fill the frontmatter `scope` with root-anchored globs covering the impact points (e.g. `["src/reports/**", "src/storage/export.*"]`). `rachis-finish` uses them to separate this task's changes from other tasks on the same branch. | Every acceptance criterion maps to known code areas; the big risks are named, each with its verification; for greenfield work, the stack choice and its rationale are recorded; `scope` is filled. |
| `3-design` | 3. System Design | Data flow; contract changes (API, events, schema, at contract level with file pointers, no pasted code); **Living Spec impact** (which spec ids change and how, or whether a new spec is warranted); test strategy (which invariants and acceptance criteria get which tests). | The user agrees on the design and the spec impact. |
| `4-tasks` | 4. Task Breakdown | An ordered checklist of atomic steps. Each one is verifiable (names its test or check) and small enough for one commit. Use `- [ ]` items. | The checklist covers every acceptance criterion. |
| `5-implement` | 5. Implementation Notes | Work through the checklist in order: implement → write/run the tests → tick `- [x]` → note any deviation from the design in section 5. Pause for the user at natural checkpoints. | Every box is ticked and the tests pass → hand off to `rachis-finish`. |

### 5. Confirm and record
- Before asking, re-read the section in the card and check it against every item in the stage's "Done when" column. Fill any gap in the card first.
- Then ask for confirmation **before** marking the section `(Done)`. In the message, go through each "Done when" item and say where the card covers it, summarize the key decisions in a few bullets, and link the card. The user is approving what the card says, not your chat summary. The checkpoint exists so the user can correct course cheaply: a wrong assumption caught at the end of 2-tech costs minutes, but caught during 5-implement it costs a rewrite.
- If the user's reply adds corrections or new information, write them into the section first. If they change the substance, ask again.
- On confirmation: update the section's status marker, the frontmatter `stage` (when advancing), and `updated_at` (today, `YYYY-MM-DD`).
- By default advance **one stage per invocation**. Continue to the next stage only if the user asks.
- **Lite planning**: when the user asks to plan it all at once ("plan the rest", "skip the checkpoints"), or the task turns out to be one module with an obvious design, offer to do `2-tech`, `3-design` and `4-tasks` in one pass and confirm them together. Each section is still written and marked `(Done)`, so the card reads the same as a staged one. Keep the separate checkpoint whenever a stage involves a contract, schema or invariant change.
- **Downgrade**: if the user says the task is actually Small, follow `rachis-start` "Switching levels" (keep the code, delete the card, finish with the Small path's tests and spec check).
- In `5-implement`, once all tasks are ticked, tell the user to run `rachis-finish` to sync the specs and close the card.

## Rules
- Going back is allowed: if a later stage invalidates an earlier one, reopen that section (`(In Progress)`), set `stage` back, and note why.
- If implementation touches files outside the card's `scope`, widen `scope` so `rachis-finish` sees them.
- Keep the card lean: decisions and pointers, no pasted code or full schemas.
- Durable "why" decisions made during design belong in the Living Spec's `## 4. Key Decisions` at finish time. Flag them in section 5 as "pending sync" so they aren't lost.
- Never delete the card here. Closing is `rachis-finish`'s job.
