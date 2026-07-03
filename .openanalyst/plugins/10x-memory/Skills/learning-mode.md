---
id: learning-mode
name: Learning Mode
whenToUse: When you want OpenAnalyst to learn from this session — capturing lessons, corrections, decisions, and preferences into the 10X knowledge base and memory so future sessions apply them automatically. Use after a non-trivial task, a correction, or a decision the user made.
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Turn what just happened into durable knowledge so the system improves over time. Use the `10xmemory` tool (modes: add, search, list) and `10xmemory.knowledge` for the company/project knowledge layer exposed through the project-bound Product Suite handle.

## What to capture
- **Corrections** — anything the user pushed back on or fixed. Record the corrected approach and the WHY, so the mistake is not repeated.
- **Decisions** — choices the user made (tools, conventions, scope, direction) and the reasoning, so they carry forward.
- **Preferences** — how the user wants work done (style, format, cadence, what to avoid).
- **Reusable findings** — a path, config value, or fact discovered this session that the user would otherwise have to restate.

## How
1. Search first (`10xmemory` mode=search) so you enrich or update an existing memory instead of duplicating it.
2. Write each item as a single, self-contained memory (mode=add) with clear source attribution and the context needed to act on it. For corrections and decisions, include a brief why.
3. Promote durable, company- or project-level knowledge into active-project `Memory.md`, `Learnings.md`, `.openanalyst/plugins/10x-memory` context, `output/10x-memory` cache/export files, or SQLite memory state when it is broader than a single task. Read cloud knowledge through `10xmemory.knowledge` only when Product Suite Settings has a handle bound to the active project.

## Rules
- Capture only what is genuinely learnable and reusable — not routine task steps or one-off trivia.
- Lift facts from what actually happened; never invent. Drop timestamps, counts, and historical asides.
- Don't duplicate the consolidation pass — capture cleanly now; the memory-consolidation skill merges and prunes later.

<!-- Internal tool map: 10xmemory mode add/search/list, 10xmemory.knowledge. -->
