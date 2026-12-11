# Component unification

## Assignment
Inspect the current local working tree and identify repeated UI components and styles. Unify genuinely equivalent components using shared implementations and variants only where appropriate. Preserve visual appearance, behaviour, accessibility, and existing intentional differences. Do not introduce speculative abstractions.

## Execution
- Follow root AGENTS.md and CLAUDE.md. Check local changes and coordinate with concurrent agents before editing. If no frontend exists, report the blocker; do not build a new interface under this assignment.
- Keep changes scoped to component consolidation. No redesign, new visual tokens, Shift+Z comparison, A/D variant controls, product features, or schema/storage changes.
- Verify typecheck, production build and relevant Playwright interactions; compare before/after rendering where available. Report files changed, consolidated components, intentional exceptions and blockers concisely.
- Do not push, merge or deploy without explicit instruction.
