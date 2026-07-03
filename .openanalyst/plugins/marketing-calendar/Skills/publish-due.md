---
id: publish-due
name: Publish Due Marketing Entries
whenToUse: When the user asks to publish marketing entries that are due now or within a specified window.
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

Publish due entries by looping through local calendar state and using the
`post-to-social` workflow for each selected entry.

## Flow

1. Call `marketing.list_due` for the requested window.
2. Show the entries that are due and ask which ones to publish.
3. For each approved entry, fetch it with `marketing.get_entry` and run the `post-to-social` workflow.
4. Record each result with `marketing.set_status`.

## Boundaries

- Do not publish without user approval of the due list.
- Use only visible provider/integration tools for external posting.
- Keep local state accurate for each entry.
