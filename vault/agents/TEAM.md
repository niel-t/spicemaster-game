# Team

| Role | Owns | Hands off to |
|---|---|---|
| [[agents/planner\|planner]] | inbox → tasks, owners, order | everyone |
| [[agents/lead-designer\|lead-designer]] | game design, systems, missions, balance | lead-developer, ui-ux-designer, writer, qa-tester |
| [[agents/ui-ux-designer\|ui-ux-designer]] | screens, HUD, input-aware UI, style guide | lead-developer, qa-tester |
| [[agents/writer\|writer]] | dialogue, characters, in-game text | lead-developer |
| [[agents/lead-developer\|lead-developer]] | code in `browser-game/`, architecture, saves, performance | qa-tester |
| [[agents/qa-tester\|qa-tester]] | testing, smoke tests, bug reports | lead-developer, lead-designer |

## Typical feature flow
1. Idea in `inbox/` → planner makes a task (owner: lead-designer).
2. Lead designer writes the design + acceptance criteria → human approves.
3. UI/UX designer specs the screens; writer writes the text (in parallel).
4. Lead developer builds it on `feature/<task>` and opens a PR.
5. QA tester tests the PR on all devices → bugs go back to the lead developer.
6. Human reviews and merges; the lead designer proposes a `docs/decisions.md` entry if something was settled.
