# OA-02 10X Memory

System plugin id: OA-02
Plugin id: 10x-memory
Internal role: always-on OpenAnalyst memory and learning layer

OA-02 10X Memory is the shared memory provider for the main composer and installed plugin apps inside the active project. It combines database-backed memory records, project/workspace recall, indexed `Memory.md` files, memory hooks, and project-bound Product Suite knowledge when a handle is available.

## Engine Priority

Read this file first for Memory work, then read the smallest relevant set of capital-start Markdown files, Skills, Agents, Tools metadata, Scripts, DB, and state files. Do not invent memory tools from prose. Only call real runtime tools that are visible in the current tool schema/session.

## Session And Project Scope

Memory is always available to the main composer, but the opened plugin app set is still scoped per chat session. Prioritize the current session's opened right-panel plugin folders before broader project recall, and do not reuse a stale opened-app set from another chat.

Memory definitions, skills, agents, tools metadata, reusable scripts, and capital-start context files stay in the active project's `.openanalyst` and `.openanalyst/plugins/10x-memory` folders. Runtime memory exports, materialized knowledge caches, hook state, and other produced files stay under `output/10x-memory` or the workspace SQLite memory store unless the user explicitly federates another project through visible Memory project-sharing tools. Root `Memory.md`, `.openanalyst/Memory.md`, and plugin `Memory.md` files are active-project context first.

Product Suite knowledge uses only the handle bound to the active project. Memory must not create a Memory-local handle, borrow a handle from another project, or fall back to stale handle state from another session.

## Memory Sources

OA-02 can surface:

- DB-backed memory records from the workspace memory store.
- Root project `Memory.md`.
- `.openanalyst/Memory.md`.
- Installed plugin app `.openanalyst/plugins/<plugin-id>/Memory.md`.
- Legacy lowercase `memory.md` files as readable fallback only.

New durable system memory files should use `Memory.md`. Other first-letter-capital Markdown files such as `Learnings.md`, `Script.md`, `Tools.Md`, and `Tools/<Name>.md` are priority context files for the engine across all plugins.

## Hooks

Hooks are lifecycle behavior, not model-invented tool calls. Memory hooks can inject recall before planning, compact summaries, identify due reflective passes, and keep durable learning/state concise. If a hook is not present in the runtime, say it is unavailable instead of inventing an action.

## Short-Term And Long-Term Work

Short-term work can use visible runtime tools directly. Repeatable workflows should be captured as reusable scripts in the relevant project/plugin `Scripts/` folder and recorded in `Script.md` or `Learnings.md` with purpose, inputs, placeholders, expected `output/<id>` writes, and exact real tool/MCP sequence.

## Skills

- `Skills/memory-orchestration.md`: Shared memory flow for main composer and plugin apps.
- `Skills/memory-files-index.md`: Exact `Memory.md` file indexing and reading behavior.
- `Skills/memory-consolidation.md`: Reflective consolidation and cleanup pass.

## Agents

- `Agents/memory-consolidator.md`: Background/dream pass for deduping and consolidating memory.

## Tools Metadata

Tool files describe runtime capabilities and UI bindings. They are metadata, not callable tool schemas by themselves.

- `Tools/10xmemory.md`
- `Tools/10xmemory.files.md`
- `Tools/10xmemory.overview.md`
- `Tools/10xmemory.projects.md`
- `Tools/10xmemory.set-shared.md`
- `Tools/10xmemory.export.md`
- `Tools/10xmemory.forget-file.md`
- `Tools/10xmemory.knowledge.md`

## Runtime Boundary

The Memory folder teaches the engine what OA-02 can do and where memory files live for the active project only. Runtime calls still come from core tools, real MCP tools, or materialized OpenAnalyst runtime tools. If a needed memory source or tool is absent from the visible index/session, say it is absent instead of scanning broadly or inventing paths.
