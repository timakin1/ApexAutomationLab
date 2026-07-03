---
id: post-to-social
name: Post To Social
whenToUse: When the user explicitly asks to publish one marketing-calendar entry to a connected social platform.
componentIds: [display.heading, display.status-chip, composite.result-card]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Publish one local marketing entry to one social provider. The local side uses
visible `marketing.*` tools. The external social side must use only
provider/integration tools visible in the active runtime schema.

## Flow

1. Fetch the entry with `marketing.get_entry`.
2. Confirm provider, destination account/page, copy, media, and timing.
3. Check for visible provider posting/upload tools. If absent, set the entry to failed with a provider-unavailable reason.
4. Build params only from the visible provider schema.
5. Set the entry to posting, run the provider action, then set posted/failed with the returned permalink or error.

## Boundaries

- Do not invent provider tool names or hard-code action ids.
- Never leave the local entry stuck on posting.
- Publish only on explicit user request or a Calendar publish action.
