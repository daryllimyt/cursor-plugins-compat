# Cursor plugins

Official Cursor plugins for popular developer tools, frameworks, and SaaS products. Each plugin is a standalone directory at the repository root with its own `.cursor-plugin/plugin.json` manifest.

This fork adds generated compatibility catalogs for Codex and Claude Code while
keeping the upstream Cursor manifests intact. The compatibility files are
generated from the Cursor marketplace plus [`compat/targets.json`](compat/targets.json),
so upstream updates remain straightforward to merge.

## Use with Codex

Add this repository as a marketplace, then install a plugin from `/plugins` in
a new Codex session:

```bash
codex plugin marketplace add daryllimyt/cursor-plugins-compat
codex
```

Codex currently publishes the plugins whose required components can load
without Cursor-specific hooks:

- `teaching`
- `cli-for-agent`
- `cursor-sdk`
- `thermos`

`cursor-sdk` still operates on Cursor APIs and requires its documented Cursor
credentials; compatibility here means it can be invoked safely from Codex.
`thermos` asks Codex to run its two review passes as parallel subagents; Claude
Code uses the plugin's bundled custom review agents.

## Use with Claude Code

Add the marketplace and install a plugin by name:

```text
/plugin marketplace add daryllimyt/cursor-plugins-compat
/plugin install teaching@cursor-plugins-compat
```

Claude Code additionally publishes plugins whose bundled custom agents map to
Claude Code's plugin model. Cursor `rules/` are not imported.

## Compatibility boundaries

The compatibility layer intentionally excludes plugins that would load but fail
at runtime:

| Plugin               | Reason                                                   |
| :------------------- | :------------------------------------------------------- |
| `continual-learning` | Cursor-specific stop hooks, transcripts, and state paths |
| `ralph-loop`         | Cursor-specific stop and response hook contracts         |
| `pr-review-canvas`   | Requires the Cursor Canvas runtime and SDK               |
| `docs-canvas`        | Requires the Cursor Canvas runtime and SDK               |

`pstack` is experimental under Claude Code: its bundled agents load, but its
transcript and model-configuration workflows still refer to Cursor locations.

Regenerate and validate the compatibility layer after pulling upstream changes:

```bash
node scripts/generate-compat.mjs
node scripts/validate-compat.mjs
```

## Plugins

| `name` | Plugin | Author | Category | `description` (from marketplace) |
|:-------|:-------|:-------|:---------|:-------------------------------------|
| `continual-learning` | [Continual Learning](continual-learning/) | Cursor | Developer Tools | Incremental transcript-driven memory updates for AGENTS.md using high-signal bullet points only. |
| `cursor-team-kit` | [Cursor Team Kit](cursor-team-kit/) | Cursor | Developer Tools | Internal team workflows used by Cursor developers for CI, code review, shipping, local automation, and verification. |
| `thermos` | [Thermos](thermos/) | Cursor | Developer Tools | Thermo-nuclear branch review: deep security/correctness audits, harsh code-quality rubrics, parallel subagents, thermos orchestration, and optional merge-ready PR flows. |
| `create-plugin` | [Create Plugin](create-plugin/) | Cursor | Developer Tools | Scaffold and validate new Cursor plugins. |
| `agent-compatibility` | [Agent Compatibility](agent-compatibility/) | Cursor | Developer Tools | CLI-backed repo compatibility scans plus Cursor agents that audit startup, validation, and docs against reality. |
| `cli-for-agent` | [CLI for Agents](cli-for-agent/) | Cursor | Developer Tools | Patterns for designing CLIs that coding agents can run reliably: flags, help with examples, pipelines, errors, idempotency, dry-run. |
| `pr-review-canvas` | [PR Review Canvas](pr-review-canvas/) | Cursor | Developer Tools | Render PR diffs as interactive Cursor Canvases organized for reviewer comprehension — groups changes by importance, separates boilerplate from core logic, and highlights tricky or unexpected code. |
| `docs-canvas` | [Docs Canvas](docs-canvas/) | Cursor | Developer Tools | Render documentation — architecture notes, API references, runbooks, and codebase walkthroughs — as a navigable Cursor Canvas with sections, table of contents, diagrams, and cross-references. |
| `cursor-sdk` | [Cursor SDK](cursor-sdk/) | Cursor | Developer Tools | Build apps, scripts, CI pipelines, and automations on top of the Cursor TypeScript SDK (@cursor/sdk) — runtime selection, auth, streaming, MCP, error handling, and ready-to-extend integration patterns. |
| `orchestrate` | [Orchestrate](orchestrate/) | Cursor | Developer Tools | Fan large tasks out across parallel Cursor cloud agents with planners, workers, verifiers, and structured handoffs. |
| `pstack` | [pstack](pstack/) | Lauren Tan | Developer Tools | if you want to go fast, go deep first. pstack helps you write less, but higher quality code. rigorous agent workflows you can parallelize with confidence. |

Author values match each plugin’s `plugin.json` `author.name` (Cursor lists `plugins@cursor.com` in the manifest).

## Repository structure

This is a multi-plugin marketplace repository. The root `.cursor-plugin/marketplace.json` lists all plugins, and each plugin has its own manifest:

```
plugins/
├── .cursor-plugin/
│   └── marketplace.json       # Marketplace manifest (lists all plugins)
├── plugin-name/
│   ├── .cursor-plugin/
│   │   └── plugin.json        # Per-plugin manifest
│   ├── skills/                # Agent skills (SKILL.md with frontmatter)
│   ├── rules/                 # Cursor rules (.mdc files)
│   ├── mcp.json               # MCP server definitions
│   ├── README.md
│   ├── CHANGELOG.md
│   └── LICENSE
└── ...
```

## License

MIT
