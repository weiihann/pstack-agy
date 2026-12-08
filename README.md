# pstack-agy

Rigorous engineering workflows, principles, playbooks, and custom subagents for [Google Antigravity](https://antigravity.google/).

`pstack-agy` is an Antigravity-native port of [Cursor pstack](https://github.com/cursor/plugins/tree/main/pstack), modeled after [pstack-omp](https://github.com/weiihann/pstack-omp). It keeps the upstream workflow catalog, playbooks, principles, references, and verification scripts while replacing Cursor-only runtime assumptions with a native Antigravity plugin manifest, custom subagents, and the `pstack-agy` runtime adapter.

## What is included

- Native Antigravity plugin manifest (`plugin.json`) validated with `agy plugin validate --strict`.
- The upstream pstack skills, principles, playbooks, scripts, and supporting references.
- Benny's three fail-closed issue-triage and reproduction skills.
- `poteto-mode` for routing work through the right playbook.
- `pstack-agy` for translating roles, delegation, model tiers, workspace isolation, transcripts, questions, and schedules to Antigravity.
- `orchestrate-agy` for coordinating parallel Antigravity subagents outside `poteto-mode`.
- Eight native Antigravity custom subagents under `agents/`: `poteto-agent`, `designer`, `reviewer`, `security-reviewer`, `librarian`, `synthesizer`, `pstack-explorer`, and `comment-sicko`.
- Daily upstream synchronization that opens a verified pull request when upstream `cursor/plugins` updates `pstack`.

The original Cursor repository (`cursor/plugins/tree/main/pstack`) is the content authority.

## Install

Install from GitHub using the Antigravity CLI:

```bash
agy plugin install https://github.com/weiihann/pstack-agy
```

Or install from a local checkout:

```bash
agy plugin install /path/to/pstack-agy
```

For manual workspace or global installation (App, CLI, or IDE), copy this directory into `<project>/.agents/plugins/pstack-agy/` or `~/.gemini/config/plugins/pstack-agy/`.

Verify the installation:

```bash
agy plugin list --json
agy agents
```

Remove it with `agy plugin uninstall pstack-agy`. The plugin runs with the active workspace permissions and sandbox policy; review the source before installing and update deliberately.

## Quick start

Start substantial work in a fresh Antigravity session with `/poteto-mode`. Use `pstack-agy` when a workflow needs subagent delegation or Antigravity-specific lifecycle behavior.

The runtime adapter maps canonical pstack roles to Antigravity's built-in `research` subagent and this plugin's custom agents (`poteto-agent`, `designer`, `reviewer`, `security-reviewer`, `librarian`, `synthesizer`, `pstack-explorer`, and `comment-sicko`). Missing integrations are reported honestly and fail closed; for example, Benny requires an available Slack/tracker/control adapter rather than pretending those tools exist.

## First-time setup

After installing, start a new Antigravity session in the project you want to work on and run:

```text
/setup-pstack
```

It records your reasoning budget and per-role Antigravity subagent model tiers (`inherit`, `flash_lite`, `flash`, or `pro`) in `.pstack/config.md` (or `$PSTACK_CONFIG` when set).

> **Note on model diversity:** Antigravity's `invoke_subagent` `Model` parameter and custom agent `model:` frontmatter select model tiers (`inherit`, `flash_lite`, `flash`, `pro`), not arbitrary provider/model IDs. Different tiers do not establish cross-vendor model independence. When a review requires a second model family, run it in a session switched with `/model` or `agy --model <model-id>`, or disclose that the review panel ran on a single model family.

Then route your first real task through the main workflow:

```text
/poteto-mode add a small feature and prove it works end to end
```

The setup skill may offer to create a project verification skill or formal verification skill when the project has none. Read [`skills/setup-pstack/SKILL.md`](skills/setup-pstack/SKILL.md) for the complete setup contract.

## Automatic upstream updates

`.github/workflows/upstream-sync.yml` checks `cursor/plugins` `main` every day at 04:17 UTC and can also be started manually. The pinned baseline lives in `upstream.lock.json`.

The updater:

1. Fetches the latest upstream revision.
2. Normalizes known Cursor runtime bindings for Antigravity.
3. Updates only upstream-owned files.
4. Preserves Antigravity adapters and protected portability adaptations.
5. Stops before writing if an adapted file changed upstream.
6. Runs verification, updater tests, Bun tests, and strict TypeScript checking.
7. Opens a pull request only after those checks pass.

Run it locally:

```bash
npm run sync:check
npm run sync:apply -- --dry-run
npm run sync:apply
```

Protected adaptation changes require a human merge decision. The updater never silently overwrites them.

## Development and verification

```bash
npm run verify
npm run test:sync
agy plugin validate --strict .
bun install --cwd skills/poteto-mode/scripts --frozen-lockfile
bun test watch-pr
bunx tsc --project skills/poteto-mode/scripts/watch-pr/tsconfig.json --noEmit --strict
```

`npm run verify` checks the plugin manifest, agent frontmatter and tool allowlists, skill inventory, frontmatter, local references, upstream lock, and forbidden vendor-specific runtime bindings.

## Host contract

Read [`skills/pstack-agy/references/runtime.md`](skills/pstack-agy/references/runtime.md) before adapting a workflow. It defines canonical roles, capability mapping, model tiers, workspace isolation, transcript handling, interaction fallbacks, and verification ownership for Antigravity.

## License and attribution

MIT. See [`LICENSE`](LICENSE) and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

The pstack-derived material is adapted from Lauren Tan's original work in `cursor/plugins`. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for full attribution and license text.
