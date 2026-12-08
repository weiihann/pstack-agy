# Antigravity pstack runtime contract

This file is the Antigravity binding for the imported pstack skills. Read it before using any instruction that mentions a task runner, subagent, model, transcript, question tool, skill path, or long-running loop.

## Runtime selection

Use only the tools and subagents the live Antigravity session exposes. Active tool schemas, permissions, terminal sandbox rules, and user instructions always take precedence. When a capability is unavailable on the current surface (for example, `invoke_subagent` in a surface that omits it, or `/browser` when Chrome/built-in browser is unavailable), preserve the workflow gate and use the nearest truthful local equivalent. Never claim a subagent, review, transcript check, or live run happened unless Antigravity actually executed it.

## Canonical roles

| pstack role | Antigravity `TypeName` | Required behavior |
| --- | --- | --- |
| `explorer` | `research` or `pstack-explorer` | Read-only repository reconnaissance and trace reduction. |
| `watcher` | `pstack-explorer` | Observe one exact state transition, then terminate. |
| `planner` | `designer` | Technical architecture, decomposition, and sequencing. |
| `designer` | `designer` | Product, interaction, or alternative design candidates. |
| `reviewer` | `reviewer` | Independent read-only code, protocol, or behavioral review. |
| `security-reviewer` | `security-reviewer` | Independent read-only security review lane. |
| `researcher` | `librarian` | Source-verified external documentation and API research. |
| `synthesizer` | `synthesizer` | Adjudicate frozen reports without changing their evidence. |
| `implementer` | `poteto-agent` | Bounded implementation or test changes with explicit ownership. |
| `owner` | `poteto-agent` | One coupled implementation session retained via `send_message`. |
| `mechanical` | `poteto-agent` (`flash` / `flash_lite`) | Fully specified low-judgment edits. |

Use `comment-sicko` exclusively for **no-comments**. The live session's subagent inventory wins over this document.

Every child brief must stand alone. It must name its goal, role, writable scope, acceptance criteria, verification command, forbidden scope, and report format. Children never call `invoke_subagent` or `define_subagent` unless the parent explicitly designates a coordinator.

## Models and configuration

Antigravity selects subagent models by tier (`inherit`, `flash_lite`, `flash`, `pro`) via `invoke_subagent`'s `Model` argument or an agent's frontmatter `model:` field. It does not accept arbitrary `provider/model-id` strings in `invoke_subagent`.

- `inherit` (or `inherit-parent`) runs a role on the parent session's model.
- Different tiers do not prove different model families. Never claim multi-vendor review independence unless separate vendor models actually ran (for example via `/model` or `agy --model <id>`). Disclose single-family panels honestly.
- A panel list controls fan-out: one subagent runs per entry.

The optional configuration path is `$PSTACK_CONFIG`. If unset, use `.pstack/config.md` in the current project. Never write configuration to a vendor-specific home directory or modify installed plugin files.

## Questions, checklists, and interaction

- Use `ask_question` for structured multi-choice questions. Use plain chat text for simple yes/no questions.
- Use `update_steps` to track multi-step workflow checklists.
- An observable fact belongs to a probe or verification run, not a user question.

## Skills, paths, and bundled scripts

- Antigravity exposes every installed skill as `/<skill-name>` (for example `/poteto-mode`, `/setup-pstack`, `/interrogate`).
- Within a skill directory, reference sibling files by relative path (`playbooks/<name>.md`, `references/<name>.md`, `scripts/...`) or resolved path from the discovered `SKILL.md`.
- Installed plugins live in a read-only plugin directory (`~/.gemini/config/plugins/<plugin-name>` or `.agents/plugins/<plugin-name>`). Never run `bun install`, `npm install`, or write temporary outputs inside a plugin directory. Copy bundled scripts (such as `poteto-mode/scripts` or `statechart` outputs) into conversation scratch (`<appDataDir>/brain/<conversation-id>/scratch/`) and run them there with the target repository as the working directory.

## Transcripts and history

- Current-conversation and subagent transcripts live at `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (compact) and `transcript_full.jsonl` (full).
- For multi-session mining (`recall`, `automate-me`), use explicitly scoped workspace history or `$PSTACK_TRANSCRIPTS_DIR`. Never run upstream Cursor transcript globs or scan unrelated projects.
- If no transcript source is available, report the gap and continue only with live and shared-record evidence.

## Long-running work, schedules, and verification

- Cursor `/loop` is not present. For timed heartbeats inside an explicitly requested autonomous run, use Antigravity's `schedule` tool (`DurationSeconds` or `CronExpression`) and cancel active schedules with `manage_task` when done. Never use shell `sleep` as a timer, and never create a background schedule without user authorization.
- Never call `swarm` unless the user explicitly invoked `/swarm`; use parallel `invoke_subagent` calls or `run_workflow` for programmatic fan-out.
- Loading a skill never authorizes pushing, merging, force-pushing, posting externally, deploying, or deleting user data. Preserve all approval gates.
- The root coordinator owns user interaction, approvals, integration (including integrating `branch`/`share` subagent workspaces before killing them), and final verification. A worker report is evidence, not proof.
