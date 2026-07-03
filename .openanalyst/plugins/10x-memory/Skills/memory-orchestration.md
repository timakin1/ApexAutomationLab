---
id: memory-orchestration
name: Memory Orchestration
whenToUse: When the user wants the main composer or another plugin to remember, search, inherit, export, or forget project memory.
componentIds: [data.table, display.kpi-stat]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep Memory definitions, reusable scripts, and capital-start context files in `.openanalyst/plugins/10x-memory`. Write runtime exports, materialized knowledge caches, hook state, and other produced files under `output/10x-memory/` or the workspace SQLite memory store.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Use OA-02 10X Memory as the shared context layer for all plugin apps.

1. Search or list memory before planning cross-plugin work when project context matters.
2. Write new memory with clear source attribution; include the source plugin or workflow in metadata when relevant.
3. Use the Projects page/tools when the user wants another project's memories available inside the active project.
4. Use the Memory Files page/tools to show visible DB memory records and literal `Memory.md` files. `10xmemory.files` returns DB rows in `files` and markdown files in `memoryFiles`.
5. Use the Knowledge page/export flow only when Product Suite Settings has a handle bound to the active project. Fetched knowledge/tools must be materialized into the workspace SQLite store, active-project `Memory.md`/`Learnings.md` files, or `output/10x-memory` cache/export files before treating them as durable context.
6. If the task needs external Product Suite actions outside knowledge recall, hand that work back to the main chat or the relevant plugin app. Memory should provide context, exact memory paths, and learned facts only.
7. For `Memory.md` work, call `10xmemory.files` first, then read the exact `memoryFiles[].path` with core file tools. If the needed file is absent from the index, say it is absent instead of scanning broadly or inventing paths.
8. Early in a session, call `memory.due_passes` to see which scheduled reflective passes the Reflective Memory Maintenance schedule has marked due. For each one returned, dispatch the named agent via the task tool (Memory Consolidator / Learning Agent / Insights Analyst) in the background when you don't need the result inline, so the maintenance runs without filling the main context. Reading clears the markers, so each pass runs once per cadence.
9. Treat hooks as lifecycle behavior. Hooks can inject recall, mark due passes, or compact summaries; they are not model-created tool names.

<!-- Internal tool map: 10xmemory mode add/search/list/forget, 10xmemory.projects, 10xmemory.set_shared, 10xmemory.files, 10xmemory.knowledge, 10xmemory.export, memory.schedule_tick, memory.due_passes. -->
