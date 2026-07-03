---
id: brand-dna
name: Brand DNA and Campaign Briefs
whenToUse: When the user wants to analyze a website/design source, sync DESIGN.md, restore Brand DNA versions, or create campaign briefs.
componentIds: [form.input, data.table, media.preview]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, engine/runtime capabilities, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep definitions and reusable scripts in `.openanalyst/plugins/generative`. Write generated media, uploads, cache files, Library folders, and runtime state under `output/generative/` or the workspace SQLite store; never put generated output in the plugin definition folder.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, app tab, runtime adapter, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Read `Index.md` first. Brand DNA turns verified design context into reusable creative direction.

Use the Generative Studio engine/runtime Brand DNA actions when available. If they are not available, read/write only verified files with core tools and say runtime Brand DNA actions are unavailable.

1. Analyze a URL through the runtime Brand DNA analyzer when available.
2. Sync, save, reset, or restore Brand DNA through the runtime workspace store when available.
3. Create or export campaigns through the runtime campaign planner when available.
4. Keep visible model labels as `OpenAnalyst-I1` and `OpenAnalyst-V1`; do not expose backend keys or provider names.
