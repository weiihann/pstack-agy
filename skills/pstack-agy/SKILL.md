---
name: pstack-agy
description: "Antigravity runtime adapter for poteto-mode. Maps canonical pstack roles and lifecycle protocols to Antigravity subagents, parallel dispatch, workspace isolation, follow-ups, model tiers, and verification."
---

# pstack on Antigravity

`poteto-mode` is the sole router. It selects the playbook, canonical role, step order, and lifecycle protocol. This adapter translates those choices to Antigravity (`agy` CLI, Antigravity App, and Antigravity IDE). It never selects a playbook, repeats the playbook index, or changes a playbook gate.

While this skill is active, its role map is the specific pstack execution contract. Generic host instructions remain valid outside pstack work.

## Canonical role map

Use the live session's available subagents. Antigravity bundles `research`, `self`, `image-generator`, and `browser` (via `/browser` where available). This plugin ships `poteto-agent`, `designer`, `reviewer`, `security-reviewer`, `librarian`, `synthesizer`, `pstack-explorer`, and `comment-sicko` under `agents/`.

| Canonical role | Antigravity `TypeName` | Default `Workspace` | Contract |
|---|---|---|---|
| `explorer` | `research` (or `pstack-explorer` when shell git/trace inspection is needed) | `inherit` | Read-only repository reconnaissance, trace reduction, narrow audits. |
| `watcher` | `pstack-explorer` | `inherit` | Observe one exact generation or external-state transition (`watch-pr`, `gh pr checks`), then terminate. |
| `planner` | `designer` | `inherit` or `branch` | Technical planning, architecture, decomposition, sequencing, and non-visual design candidates. |
| `designer` | `designer` | `branch` | Visual, interaction, and product-design candidates. |
| `reviewer` | `reviewer` | `inherit` | Independent read-only code, protocol, or behavioral review. |
| `security-reviewer` | `security-reviewer` | `inherit` | Independent read-only security review lane. |
| `researcher` | `librarian` | `inherit` | Source-verified external library, framework, API, protocol, or version research. |
| `synthesizer` | `synthesizer` | `inherit` | Cross-report synthesis, adjudication, and advisory judgment over frozen evidence. |
| `implementer` | `poteto-agent` | `branch` (concurrent) or `inherit` (sole writer) | Bounded implementation or test changes with explicit write ownership. |
| `owner` | `poteto-agent` | `inherit` (or dedicated worktree) | One coupled multi-step implementation session retained through `send_message` follow-ups. |
| `mechanical` | `poteto-agent` (`Model: "flash"` or `"flash_lite"`) | `branch` or `inherit` | Fully specified low-judgment edits. Ambiguity returns to the root. |

The reference Antigravity roster is closed:

```text
research
pstack-explorer
designer
reviewer
security-reviewer
librarian
synthesizer
poteto-agent
comment-sicko
```

A canonically routed `invoke_subagent` call's `TypeName` must be one of those names (or `self` only as a disclosed fallback when a custom agent is unavailable). Canonical role labels and model names are not `TypeName` values.

`poteto-agent` is the code-writing delegate. It reads `poteto-mode/SKILL.md` in full, including the Principles index, before any work; a generic `self` subagent can skip that read and drift from the playbook's principles. Put the absolute path of `poteto-mode/SKILL.md` in every `poteto-agent` brief, and never spawn one to run a playbook itself. `comment-sicko` is reserved for the **no-comments** skill.

### Security review

Use `security-reviewer` for an independent security lane. Keep it read-only and separate from ordinary code review when both are required. A later `synthesizer` or `reviewer` session may adjudicate frozen reports; it does not replace the primary security review.

### Read-only boundary honesty

Read-only plugin agents (`pstack-explorer`, `reviewer`, `security-reviewer`, `librarian`, `synthesizer`, `comment-sicko`) omit `edit_file` and `write_file`, but retain `run_command` for source and git inspection. Their prompts forbid mutating commands; this is a scope contract, not a read-only filesystem sandbox. Parent permissions and Antigravity's terminal sandbox remain authoritative. Never widen permissions to satisfy a playbook.

## Subagent contract

The root coordinator performs every `invoke_subagent` call. A child never calls `invoke_subagent` or `define_subagent`, never starts a nested playbook, and never asks the user directly. Put `Do not call invoke_subagent, define_subagent, or ask the user directly` under `FORBIDDEN` in every child brief.

Children start with a clean context window and do not inherit the parent's conversation history. Every prompt must stand alone with exact paths, base SHA, constraints, and acceptance criteria.

### Single subagent

```text
invoke_subagent(
  TypeName="poteto-agent",
  Role="Parser Overflow Worker",
  Model="inherit",
  Workspace="branch",
  Prompt="Read /abs/path/to/poteto-mode/worker.md before anything else.\n\nGOAL\n..."
)
```

Use `Workspace: "branch"` (or `"share"` where supported) for concurrent writers that need isolated worktrees. Integrate edits from any `branch` or `share` workspace BEFORE calling `manage_subagents(Action="kill")`, because killing a subagent deletes its branched/shared workspace. Use `Workspace: "inherit"` for read-only delegates and for a sole long-lived owner operating in the active checkout or an explicit Git worktree.

### Parallel panel

Launch every independent participant in one parallel tool-call turn (multiple `invoke_subagent` calls in the same turn) before consuming any result. Give each sibling a distinct 2-5 word `Role` and record its returned `conversationId`.

When all parallel subagents are launched and nothing else is actionable in the root turn, stop calling tools and let Antigravity wake you reactively as completion messages arrive. Never poll `manage_subagents` in a loop or use shell `sleep`.

Separate concurrent writers with `Workspace: "branch"` (or disjoint scratch output paths). Freeze candidate artifacts and SHAs before launching reviewers. Freeze reviewer reports before launching a separate `synthesizer` session.

For large structured fan-outs or multi-stage pipelines where orchestration itself is code (such as one reviewer per changed file across many files), `run_workflow` may orchestrate parallel agents directly. Never invoke `swarm` unless the user explicitly invoked `/swarm`.

### Follow-ups, inspection, and cancellation

- Record each subagent's `conversationId`, `TypeName`, `Role`, scope, `Workspace`, and base SHA.
- Send an in-scope correction, answer, or next coupled phase to an existing idle subagent with `send_message(Recipient=<conversationId>, Message=...)`. Sending a message automatically wakes an idle subagent with its context intact.
- List active subagents with `manage_subagents(Action="list")`.
- Cancel stale, superseded, or scope-breaching subagents with `manage_subagents(Action="kill", ConversationIds=[...])` only after integrating or explicitly discarding any `branch`/`share` edits.
- When a report is incomplete, ambiguous, or suspicious, inspect the subagent's transcript at `<appDataDir>/brain/<conversationId>/.system_generated/logs/transcript.jsonl` (and `transcript_full.jsonl` when truncated).
- Never steer a reviewer toward a preferred conclusion. Ignore stale generation reports.

A subagent report is evidence, not completion. The root inspects the artifact and runs verification.

## Brief shape

Under `poteto-mode`, a brief's first line is `Read <path>/worker.md before anything else.`, with `<path>` the absolute path of the `poteto-mode` skill folder. Every parallel participant carries that line in its own `Prompt`.

A dispatch is forbidden until its brief contains:

**GOAL**  
One-sentence outcome executable by a stranger.

**ROLE**  
The canonical role, mapped Antigravity `TypeName`, authority, and expected stance.

**SCOPE**  
Writable and non-writable paths, exact slice or race arm, workspace mode or worktree/branch, and every output path. State the one-writer assignment.

**CONTEXT**  
Repository root, relevant source paths, base SHA, frozen artifacts, active skill and playbook paths (including absolute `poteto-mode/SKILL.md` for `poteto-agent`), settled assumptions, and known gotchas.

**ACCEPTANCE**  
Checkable observable outcomes, one per line.

**VERIFY**  
Exact commands, fixtures, runtime probes, comparison baselines, environment requirements, and known false-positive or false-negative risks.

**TIMEBOX**  
A rough cap. At the cap, return partial evidence and stop instead of broadening scope.

**FORBIDDEN**  
At minimum: no `invoke_subagent` or `define_subagent` calls; no nested playbooks; no out-of-scope fixes; no unrequested migrations; no shared-path edits outside ownership; no merge; no direct user questions; no completion claim without executed verification.

**REPORT**  
Require `PASS | ISSUES | BLOCKED`, semantic role and `conversationId`, branch and exact SHAs where applicable, verdict and evidence, changed files or artifacts, actual verification commands and results, deviations, unresolved risks, and parent actions.

**STANDING**  
Copy the active playbook's standing policy text verbatim when it supplies one.

## Canonical protocols

### Bounded session

1. Author one standalone brief.
2. Call `invoke_subagent` with the mapped `TypeName`, `Model`, and `Workspace`.
3. Record its `Role`, `conversationId`, scope, workspace mode, base SHA, and expected artifact.
4. Wait reactively for its completion message.
5. Inspect its transcript if the report is incomplete or suspicious.
6. Send at most one `send_message` correction within the same unit.
7. Integrate edits (if `branch`/`share`), inspect the artifact, and independently run the promised verification.
8. Accept the unit only after parent verification passes.

A role or unit change requires a fresh subagent.

### Panel

1. Partition independent slices or race arms with one `invoke_subagent` call per participant.
2. Launch every participant in one turn before waiting for any result.
3. Track participants by `Role` and `conversationId`, never arrival order.
4. Wait reactively for required completions, or terminate unneeded workers with `manage_subagents(Action="kill")`.
5. Freeze candidate artifacts, branches, head SHAs, reports, and hashes.
6. Launch independent reviewers in a new parallel turn only after candidates are frozen.
7. Freeze verdicts before launching a separate `synthesizer` when adjudication is needed.
8. Treat synthesis as advice. The root selects and verifies.

Do not mix implementers, reviewers, or synthesizers in one session. Do not let reviewers race a moving head.

### Long-lived owner

1. Launch one `poteto-agent` subagent (`Workspace: "inherit"` or a dedicated Git worktree) with the complete owner brief.
2. Record its `conversationId` and reuse it via `send_message`. Do not start a sibling owner for the same unit.
3. The owner works only in its assigned branch and paths and never spawns children.
4. Send a `send_message` follow-up only for the next coupled phase, an in-scope correction, an answer resolved from evidence, or explicit authorization.
5. Require a terminal report at each verification boundary.
6. Independently verify the boundary before authorizing the next phase.
7. Terminate on ownership violation, stale generation, or terminal scope breach.

### One-shot watcher

1. Launch one `pstack-explorer` subagent (`Workspace: "inherit"`, `Model: "flash"` or `"inherit"`).
2. Put the exact branch, head SHA, generation, watched predicate, stop predicate, and timebox in the brief.
3. Require one meaningful event and a terminal report.
4. Discard any report whose generation no longer matches.
5. Launch a fresh watcher for each new generation.
6. Terminate when the stop predicate is met or the work is superseded.

For timed heartbeats inside an authorized autonomous run, use Antigravity's `schedule` tool (one-shot `DurationSeconds` or recurring `CronExpression`, never shell `sleep`). Do not create a schedule or daemon without an explicit user request or authorized autonomous run.

## Interactions and decisions

Children resolve uncertainty from source, standing policy, frozen evidence, or the brief. Otherwise they use the safest reversible interpretation and report the assumption, or return `BLOCKED` with the exact missing decision and evidence gathered.

The root resolves a child question and sends the answer via `send_message`. Use `ask_question` for multi-choice product preferences, unavailable authority, or irreversible actions not covered by standing orders (and plain text for simple yes/no questions).

## Ownership and verification

- One writer per branch, worktree, mutable state, and output path.
- Separate sessions own implementation, review, judgment, and synthesis.
- Isolate concurrent writers with `Workspace: "branch"` (or disjoint paths).
- A worker's report never verifies its own work.
- Record branch, base SHA, and exact head SHA or artifact generation.
- Prefer behavioral proof over type-check-only evidence.
- A new commit, restack, conflict resolution, or applied patch creates a new generation that voids the prior verdict.
- Judges and synthesizers advise. The root owns selection, user interaction, external writes, merges, deletion, and final truth.
- Never claim cross-vendor model independence from tier differences alone.

## Model routing

Antigravity's `invoke_subagent` `Model` parameter and custom agent `model:` frontmatter select **model tiers**, not arbitrary provider/model IDs:

| Tier | Intended use |
|---|---|
| `inherit` | Same model as the parent session (default). |
| `pro` | Larger model tier for high-consequence implementation, architecture, and reviews. |
| `flash` | Faster, lighter tier for routine exploration, watchers, and mechanical work. |
| `flash_lite` | Lightest tier for trivial high-volume slices. |

Read `$PSTACK_CONFIG` (or `.pstack/config.md`) when present to choose the `Model` tier per role. When absent, pass `Model: "inherit"` (or `"flash"` for narrow watchers and mechanical edits).

Different Antigravity tiers do not prove different model families. If a workflow calls for a cross-vendor second opinion, either run that review in a session switched to another vendor model (`/model` or `agy --model <model-id>`) or disclose honestly that the panel ran on one model family.

## Writing

Apply `unslop` to every reply, brief, report, review, subagent prompt, commit message, and agent-facing edit.
