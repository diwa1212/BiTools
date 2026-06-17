# Elitia Engineering Governance

Fortune-500-style review council for this repo. Five gates, each a subagent definition with a checklist bound to `docs/standards/`:

| Gate | Definition | Enforces |
|---|---|---|
| Architecture | `agents/architecture-review.md` | `docs/standards/architecture.md` + data/API conventions |
| Design | `agents/design-review.md` | `docs/standards/design-system.md` |
| Security | `agents/security-review.md` | `docs/standards/security.md` |
| Code quality | `agents/code-review.md` | `docs/standards/code-review.md` |
| UX | `agents/ux-review.md` | Blueprint §4–6, §13 (workflows + demo script) |

## How it runs

**In Cowork (this chat):** ask Claude to "run the council" on a module/change — it spawns each agent definition as a subagent and compiles the verdict board per `commands/council.md`.

**In Claude Code (native):** copy the definitions into the config folder, then use them as real agents + the `/council` slash command:

```bash
mkdir -p .claude/agents .claude/commands
cp governance/agents/*.md .claude/agents/
cp governance/commands/council.md .claude/commands/
```

(The `.claude/` folder is write-protected from Cowork sessions, which is why the sources live here.)

Optional Claude Code hook (suggest after demo week): a `PostToolUse` hook that reminds to run `/council` when files under `src/` change in bulk.

## Cadence

- Gate per module before it's marked done (Day 3–5 of the build plan)
- Full-board run on Day 6 (all five, whole app)
- Verdicts logged in `docs/council-log.md`; concerns ticketed in `docs/backlog.md`
