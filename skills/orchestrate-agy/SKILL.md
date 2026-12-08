---
name: orchestrate-agy
description: "Coordinate Antigravity subagents on substantial work. Use when parallel discovery, specialist review, or clearly partitioned implementation will shorten or strengthen the result; skip trivial tasks."
---

# Orchestrate on Antigravity

Stay available to the user while substantive work runs in background subagents. The root coordinator owns the plan, user interaction, approvals, scope, integration, and final verification.

## 1. Frame

1. State the done predicate and the final artifact or decision.
2. Split only independent discovery, specialist review, or implementation with clear ownership. Keep tightly coupled work in one session.
3. Assign distinct primary ownership and name shared contracts before dispatch. Do not duplicate investigations or serialize a useful parallel batch merely to avoid possible file overlap.
4. Keep external side effects and approval decisions with the root.

## 2. Choose subagents

Use exact `TypeName` values exposed by the live `invoke_subagent` tool. For the `pstack-agy` roster:

| Work | `TypeName` | Suggested `Model` | `Workspace` |
|---|---|---|---|
| Narrow read-only codebase discovery | `research` or `pstack-explorer` | `flash` or `inherit` | `inherit` |
| One-shot PR/CI/status watcher | `pstack-explorer` | `flash` | `inherit` |
| Routine scoped implementation | `poteto-agent` | `inherit` | `branch` (parallel) or `inherit` (sole) |
| High-consequence or ambiguous implementation | `poteto-agent` | `pro` or `inherit` | `branch` or `inherit` |
| Mechanical edits or data collection | `poteto-agent` | `flash` or `flash_lite` | `branch` or `inherit` |
| Architecture, planning, or UI/UX design | `designer` | `pro` or `inherit` | `inherit` or `branch` |
| Code-quality verdict | `reviewer` | `pro` or `inherit` | `inherit` |
| Security verdict | `security-reviewer` | `pro` or `inherit` | `inherit` |
| External library or API research | `librarian` | `inherit` or `flash` | `inherit` |
| Cross-report synthesis | `synthesizer` | `pro` or `inherit` | `inherit` |

Honor read-only boundaries and parent sandbox policies. If a custom agent is absent in the current session, fall back to `research` (read-only) or `self` (read/write) and disclose the fallback.

## 3. Dispatch

1. Launch all independent participants in one parallel turn of `invoke_subagent` calls so they run concurrently.
2. Give every subagent a distinct 2-5 word `Role`, the most specific `TypeName`, an appropriate `Model` tier (`inherit`, `flash_lite`, `flash`, or `pro`), and a complete standalone `Prompt`.
3. Structure each assignment as `Goal`, `Scope`, `Context`, `Acceptance`, `Verify`, `Forbidden`, and `Report`. Include essential repository state, base SHA, decisions, restrictions, and contracts because subagents start with a clean context window.
4. Give concurrent writers `Workspace: "branch"` (or `"share"` where supported) or disjoint scratch output paths. Keep read-only workers on `Workspace: "inherit"`.
5. Tell ordinary workers: `Complete this assignment directly. Do not call invoke_subagent, define_subagent, or ask the user directly.`
6. Tell workers to skip project-wide formatting, linting, and full test suites when the root will run shared validation once after integration.
7. When orchestration itself is code (fanning out over many files/modules or chaining structured stages), consider `run_workflow` instead of manual turns.

Large shared context belongs in a conversation scratch file referenced by absolute path rather than duplicated across prompts.

## 4. Coordinate

- Antigravity wakes the parent reactively when subagent completion messages arrive. Continue independent root work or end the turn with no tool calls instead of polling in a loop.
- Record each subagent's `conversationId` from `invoke_subagent`.
- Use `send_message(Recipient=<conversationId>, Message=...)` to send a bounded in-scope correction, answer, or next coupled phase to an idle subagent.
- Use `manage_subagents(Action="list")` to inspect live states, and `manage_subagents(Action="kill", ConversationIds=[...])` to cancel stale or superseded work. Always integrate edits from `branch`/`share` workspaces before killing a subagent.
- Inspect `<appDataDir>/brain/<conversationId>/.system_generated/logs/transcript.jsonl` when a report is incomplete or suspicious.
- A completed subagent means the child replied; it does not mean its artifact is accepted.

## 5. Integrate

1. Wait for every required participant or record its cancellation or gap.
2. Inspect each claimed artifact and reconcile conflicts against declared ownership and contracts.
3. Run the affected validation and real user path from the root at the integrated head.
4. Return one concise result with subagent roles/IDs, accepted findings or changes, verification evidence, and unresolved gaps.

Never claim cross-vendor model diversity from tier differences alone.
