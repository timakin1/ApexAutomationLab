---
id: google-calendar-sync
name: Google Calendar Sync
whenToUse: When the user explicitly asks to import, sync, create, update, or delete Google Calendar events for the marketing calendar.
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

Two-way Google Calendar sync is on-demand only. The local side uses visible
`marketing.*` tools. The external Google Calendar side must use only
provider/integration tools visible in the active runtime schema.

## Flow

1. Confirm the requested sync window and direction.
2. Check for visible Google Calendar provider tools. If absent, say it is unavailable in this session and keep the local calendar unchanged.
3. Discover the external action schema before building event params.
4. Import events through `marketing.upsert_external` to avoid duplicates.
5. For local-to-external creation/update/delete, show the exact event payload and get confirmation for destructive changes.
6. Record created/linked/removed ids back into local marketing state.

## Boundaries

- Do not call hidden provider actions or hard-coded action ids.
- Do not use provider tools unless they are visible in the active runtime schema.
- Confirm before deleting external events.
