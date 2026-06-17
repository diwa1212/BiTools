---
description: Run the full Elitia engineering council (architecture, design, security, code, UX) on the current change scope and compile a verdict board.
---

Convene the Elitia engineering council on: $ARGUMENTS (if empty, use `git diff --name-only` against the last review tag/commit, or the most recently completed module).

Process:
1. Determine the change scope (list the files; group by area).
2. Run the five reviewers — `governance/agents/architecture-review.md`, `design-review.md`, `security-review.md`, `code-review.md`, `ux-review.md` — as subagents, each given the scope and its agent definition as the system prompt. Run them in parallel where possible.
3. Compile the verdict board:

| Gate | Verdict | Criticals | Concerns |
|---|---|---|---|

4. List every Critical with owner-ready fix descriptions, ordered by risk to the demo.
5. Decision rule: any FAIL-CRITICAL → status BLOCKED, fix and re-run only the failed gates. All PASS/CONCERNS → status CLEARED; file Concerns as tickets in `docs/backlog.md`.
6. Append one line to `docs/council-log.md`: date · scope · verdicts · decision.

Keep the board honest — a council that always passes is decoration.
