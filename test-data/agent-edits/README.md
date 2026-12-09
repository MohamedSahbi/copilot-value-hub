# Agent edits, not agent mode in chat

**What it checks (step A0b, part 2):** the older views under `/explore` now count agent work the way the phases do (ADR-0047): agent edits written to files (`agent_edit`) or the cloud agent. Agent mode in the chat panel (`used_agent`) is chat. Code review now also comes from `totals_by_feature` (decision 154). All files are synthetic: invented handles (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `usage-agent-mode-and-edits.ndjson` | 5 days of GitHub usage for 3 people: `wren-dev-sample` asks questions in agent mode only, `kite-dev-sample` has agent edits written to files, `lark-dev-sample` uses completions and Copilot reviews their PRs (passive code review, from `totals_by_feature`) |

## Steps

1. Open `/#/explore` › **Files & data** › **Load files** › `usage-agent-mode-and-edits.ndjson`.
2. In the usage table, the column is now **Agent edits**: `kite-dev-sample` Yes, `wren-dev-sample` No (agent mode in chat is chat: its **Chat** column says Yes), `lark-dev-sample` No.
3. Under "Files loaded in this tab", the file says usage for 3 users and **no** "GitHub's own phase differs" note: wren is Assist (GitHub: No Cohort, shown as "Chat-first users" where boards show GitHub's label), kite is Pair (GitHub: Phase 1), lark is Delegate from passive code review (GitHub: Phase 2).

Before this step, wren counted as agent work in the older views, and lark's code review was not read at all, so GitHub's phase differed for lark.
