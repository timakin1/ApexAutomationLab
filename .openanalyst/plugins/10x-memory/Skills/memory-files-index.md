---
id: memory-files-index
name: Memory Files Index
whenToUse: When the task needs the project root Memory.md, .openanalyst Memory.md, or plugin app Memory.md files that OA-02 indexes.
componentIds: [data.table, display.empty-state]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep Memory definitions, reusable scripts, and capital-start context files in `.openanalyst/plugins/10x-memory`. Write runtime exports, materialized knowledge caches, hook state, and other produced files under `output/10x-memory/` or the workspace SQLite memory store.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Use this skill to inspect and maintain literal `Memory.md` files without scanning unrelated folders.

1. Call `10xmemory.files` first and read the returned `memoryFiles` array.
2. Treat each `memoryFiles[].path` as the exact path to read with core file tools.
3. If the needed path is not in `memoryFiles`, say the memory file is not present in the indexed project/plugin memory set instead of inventing one.
4. Read the exact file before relying on detailed content. The runtime injects only compact excerpts.
5. Update an existing `Memory.md` when the user states a durable preference, project rule, plugin rule, or reusable learning. Keep entries short and factual.
6. Create a new `Memory.md` only in one of the indexed locations when a durable memory file is clearly needed:
   - `Memory.md`
   - `.openanalyst/Memory.md`
   - `.openanalyst/plugins/<plugin-id>/Memory.md`
7. Legacy lowercase `memory.md` is readable as a fallback, but new system memory files use `Memory.md`.
8. Do not put temporary task notes, transcripts, or one-off status updates in `Memory.md`.

Hooks read this index before or during planning. Hooks are lifecycle behavior; they are not model-invented tool calls.

<!-- Internal tool map: 10xmemory.files, core read/search/edit tools. -->
