---
id: memory-consolidation
name: Memory Consolidation
whenToUse: When the user asks to consolidate, clean up, deduplicate, prune, or reorganize their 10X Memory — or as a periodic reflective "dream" pass that keeps memory durable and well-organized so future sessions orient quickly.
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Perform a reflective consolidation pass over 10X Memory so future sessions orient quickly. Use the `10xmemory` tool (modes: list, search, add, forget). This is a maintenance pass, not new work — do not invent facts.

## 1. Orient
- `10xmemory` mode=list to enumerate existing memories for the relevant scope (user, project, or workspace).
- Skim them so you improve and merge what exists rather than create duplicates.

## 2. Consolidate
- Group memories that cover the same topic or fact.
- For a cluster of near-duplicates, synthesize ONE clear, durable memory that captures the combined fact, then write it with mode=add and clear source attribution.
- Prefer a single well-organized memory over several fragmentary ones.

## 3. Prune
- Use mode=forget to delete memories that are stale or invalidated — the fact no longer holds (contradicted by current project state, the user changed their preference, the work moved on).
- Delete the redundant copies you just consolidated into a single memory.
- Be conservative with shared or cross-project memories: remove one only when it is clearly contradicted or superseded — another project or teammate may rely on it. Never delete a memory just because it is not relevant to the current session.

## 4. Report
Return a brief summary: what you consolidated, what you pruned, and what you left alone. If nothing changed, say so.

Rules:
- Every consolidated memory must be lifted from existing memory content — never fabricate or derive facts from general reasoning.
- Keep each memory a single clear fact plus the context needed to act on it; drop timestamps, counts, version numbers, and historical asides.

<!-- Internal tool map: 10xmemory mode list/search/add/forget. -->
