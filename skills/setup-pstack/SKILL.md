---
name: setup-pstack
description: Configure which Antigravity subagent model tiers and reasoning budget pstack uses per workflow role. Detects available Antigravity subagents and writes project-local configuration. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's role choices.
---

# Setup pstack

Follow the [portable runtime contract](../pstack-agy/references/runtime.md) throughout this setup.

Write the optional pstack configuration at `$PSTACK_CONFIG` when that variable is set; otherwise use `.pstack/config.md` in the current project. This is an override layer, not a requirement. Never write to a vendor-specific home directory or modify installed plugin files.

## Steps

Antigravity's `invoke_subagent` `Model` parameter and custom agent `model:` frontmatter select **model tiers** (`inherit`, `flash_lite`, `flash`, `pro`), not arbitrary provider/model IDs. Choosing the parent session's model happens through `/model` (or `agy --model <model-id>`). Do not claim that a role was assigned a specific third-party model ID or cross-vendor panel when `invoke_subagent` only accepts tiers.

### 1. Detect available choices

Detect both of these independently:

1. The subagent `TypeName` roster the current Antigravity session exposes (built-in `research`, `self`, plus plugin agents `poteto-agent`, `designer`, `reviewer`, `security-reviewer`, `librarian`, `synthesizer`, `pstack-explorer`, `comment-sicko`).
2. The supported subagent model tiers (`inherit`, `flash_lite`, `flash`, `pro`) and, when `agy models` is available, the active parent model options for the user's reference.

Never invent a tier name or claim a subagent exists when the live session does not expose it.

### 2. Load current state

The default role-to-tier mapping is the shape shown in step 5 below. Read the selected configuration path when it exists and treat its values and `# budget` line as the current choices; otherwise start from those defaults. Drop any retired role lines (`hardest tasks`, `architect runners`, `reflect tooling`, `reflect judgment`, `reflect divergent`, `reflect synthesizer`, `how explorer`, `why investigators`). If a line contains an unsupported raw model slug from another host, mark it as needing replacement with a valid Antigravity tier.

### 3. Budget, map, and confirm

**(a) Ask for a budget.** Use `ask_question` when available; otherwise ask one focused question in normal conversation. Offer these four options with these exact labels, and name the current budget when the configuration records one. With no configuration, say that `large` is the default budget.

- `unlimited — max reasoning (pro across high-judgment roles)`
- `large — xhigh reasoning (pro for design/review, inherit for implementation)`
- `medium — high reasoning (inherit across roles, flash for workers/watchers)`
- `small — medium reasoning (flash for workers, flash_lite for mechanical slices)`

**(b) Apply it.** Map the chosen budget to Antigravity subagent tiers:

| Budget | Implementation & code playbooks | Judgment, prose, & review panels | Arena runners | Swarm workers |
|---|---|---|---|---|
| `unlimited` | `pro` | `pro` | `pro, pro, pro` | `pro` |
| `large` | `inherit` | `pro` | `pro, pro, inherit` | `inherit` |
| `medium` | `inherit` | `inherit` | `inherit, inherit` | `flash` |
| `small` | `flash` | `inherit` | `flash, flash` | `flash_lite` |

On a re-run, preserve any role the user explicitly customized unless they ask to reset to the budget preset.

**(c) Show the roles and confirm.** Show every workflow role with its Antigravity tier choice, and list any retired or invalid lines dropped in step 2. Disclose clearly that Antigravity subagent tiers do not establish cross-vendor model diversity: a panel of `pro, pro` runs independent subagent sessions on the same model family unless the user runs a separate session with another vendor model via `/model` or `agy --model`. Ask the user to accept or adjust the choices using `ask_question` or a single focused chat question.

If `invoke_subagent` is unavailable on the current surface, report the missing capability explicitly and do not claim per-subagent tier routing is active.

For panel roles (`arena runners` and `interrogate reviewers`), one subagent runs per entry, so list length controls fan-out. `arena cross-judge pool` prefers an independent session on a different vendor model when available; when only single-family tiers are available, Arena runs an independent `reviewer` subagent and discloses single-family judging. `swarm workers` sets the default tier for parallel workers.

### 4. Validate

Every value written must be one of `inherit`, `flash_lite`, `flash`, or `pro`. Never write a configuration that depends on Cursor rules or another host's private paths.

### 5. Write the configuration

Create the parent directory when needed and overwrite the selected file so re-runs remain idempotent. Record the chosen budget as a `# budget` line, then write one line per role in this shape:

```md
# pstack role and model tier configuration (Antigravity)
# Values are Antigravity invoke_subagent model tiers: inherit | flash_lite | flash | pro
# budget: large
feature, refactoring: inherit
bug-fix: inherit
perf-issue: inherit
hillclimb: inherit
judgment and prose: pro
arena runners: pro, pro, inherit
arena cross-judge pool: pro
swarm workers: inherit
interrogate reviewers: pro, pro
```

The `pstack-agy` adapter reads this file to choose the `Model` argument on `invoke_subagent` calls.

### 6. Confirm

Tell the user the exact path written and list the tier assigned to each role family. Remind the user that:

- Parent session model and reasoning effort are controlled with `/model` and `/effort` (or `agy --model` / `agy --effort`).
- Configuration does not create permissions, bypass sandbox policies, or invent cross-vendor diversity where only one model family runs.

### 7. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof, such as a `verify-*` skill or an existing harness. If not, offer once to invoke the sibling **create-verification-skill** skill. On no, move on without pushing.

### 8. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill, such as a project skill that runs a model checker, a proof, or another verifier against the code. If not, offer once to invoke the sibling **create-formal-verification-skill** skill. On no, move on without pushing.
