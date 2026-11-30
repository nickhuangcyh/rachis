---
id: auth
type: domain          # domain | flow
summary: "One sentence: the core responsibility of this domain or flow."
scope:
  - "src/auth/**"
  - "src/middleware/require-auth.*"
---

# Auth

<!--
Living Spec rules (delete this comment when you write a real spec):
- Soft limit: 80–120 lines. Longer means implementation detail leaked in, or the domain should be split.
- FORBIDDEN: internal function/class/private method names; step-by-step algorithms or control flow;
  pasted code, full DB schemas or full type definitions. Use file-path pointers instead (e.g. `src/auth/types.ts`).
- Keep section headings, frontmatter keys and `type` values in English; write the body in the team's language.
- `scope` globs are anchored at the project root: `src/auth/**` (any depth), `*.ts` (root only), `**/*.ts` (anywhere).
- Never hand-edit specs/index.json — run `rachis-tool.mjs index`.
-->

## 1. Purpose & Boundaries
- **Owns**: the core capabilities this module is responsible for.
- **Does NOT own**: adjacent responsibilities that are explicitly excluded, and which module owns them.

## 2. Invariants
> Business rules and system constraints that must always hold. Each should be backed by an automated test.
- (e.g. After 5 consecutive failed logins, the account is locked for 15 minutes. — `tests/auth/lockout.test.ts`)

## 3. External Contracts
- **Code pointers**: `src/auth/routes.ts`, `src/auth/types.ts`
- **Events / Integration**: events emitted or consumed, and external interfaces depended upon.

## 4. Key Decisions (Why / ADR)
- **Decision title**: why A was chosen over B, so future maintainers (and AIs) don't revert to the old approach.
