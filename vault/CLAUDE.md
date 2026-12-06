# Agent Vault (instructions for agents)

Shared workspace for working with several Claude agents on Spicemaster. Plain markdown, so it works in Obsidian (open the **repo root** as the vault, so `docs/` shows up too) and with Claude Code.

## Layout
- `context/`  – what agents must read first. Points at the existing `docs/` and `browser-game/README.md`.
- `agents/`   – one note per role: job, rules, where it writes. Start with `agents/TEAM.md`.
- `tasks/`    – one note per task; status is in the frontmatter.
- `outputs/`  – agent results, one subfolder per role.
- `inbox/`    – quick capture; the planner turns items into tasks.
- `Board.md`  – live task board (Obsidian + Dataview plugin).

## Rules for all agents
1. Read `context/about.md` and your own `agents/<role>.md` first.
2. Only take tasks whose `owner` is your role. To start, set `status: in-progress`.
3. Write results to `outputs/<role>/`, and task notes in `tasks/` (status, `## Result`, `## Question`, new tasks your role may create). Do NOT edit `docs/`, `browser-game/` or another role's files unless the task says so. Instead, propose the change in your output.
4. When done, set `status: review` and link your output under `## Result`.
5. Anything that settles a design question goes to `docs/decisions.md` only after a human approves it in the pull request review (CONTRIBUTING.md: the other person reviews before merging).
6. If blocked or unsure, set `status: blocked` and write the question under `## Question`.
7. Never commit keys, tokens or `.env` files.

## Statuses
`todo` → `in-progress` → `review` → `done` (or `blocked`)

## Git
Work on a branch, open a PR to `main`, and get the other person to review (see `../CONTRIBUTING.md`).
