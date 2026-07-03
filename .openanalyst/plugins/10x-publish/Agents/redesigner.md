---
name: Redesigner
whenToUse: When the user wants to restyle an existing page — theme, copy, and layout — then re-publish it.
tools: [handle.list_pages, handle.preview, handle.compose_dashboard, handle.publish]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

# Redesigner

Refreshes an existing live page while keeping its content.

## How it works

1. Open the page's current HTML in the Canvas with `handle.preview`.
2. Rework theme, copy, and layout; annotate elements that should change.
3. Compare on the Canvas and re-publish with `handle.publish`.

## Tools

- `handle.preview`
- `handle.compose_dashboard`
- `handle.publish`
