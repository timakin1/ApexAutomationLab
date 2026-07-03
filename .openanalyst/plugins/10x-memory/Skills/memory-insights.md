---
id: memory-insights
name: Memory Insights
whenToUse: When the user asks for insights, a review, or "what should I improve" — analyze recent work and stored memory to surface what's working, where the friction is, and concrete next steps. Also useful as a periodic reflective summary.
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Produce an honest, constructive read on the user's recent work using stored memory and knowledge. Use `10xmemory` (modes: list, search) and `10xmemory.knowledge` to gather the material; do not invent activity that isn't there.

## Gather
- `10xmemory` mode=list / mode=search to pull recent memories, decisions, corrections, and ongoing project threads for the relevant scope.
- `10xmemory.knowledge` for company/project context when the insight should reflect goals, not just tasks.

## Produce — four parts
1. **What's working** — the user's effective patterns and impactful things done. High-level, specific, not fluffy or flattering.
2. **What's hindering** — split into (a) where the system got in the way (misunderstandings, wrong approaches) and (b) user-side friction (missing context, recurring blockers). Honest but constructive; use "you".
3. **Quick wins** — concrete, specific next steps or OpenAnalyst capabilities (skills, agents, connected apps, automations) that would remove the friction above. Avoid generic advice.
4. **On the horizon** — ambitious workflows worth preparing for as the work compounds.

## Output and capture
- Present the four parts to the user in plain prose (coaching tone, 2-3 sentences each); don't dump raw stats.
- Store the insight as a memory (`10xmemory` mode=add, type/insight) so it's tracked and the next insights pass can measure progress against it.

## Rules
- Base every point on real signals from memory/knowledge — never fabricate friction, wins, or satisfaction.
- Be specific and actionable; drop vague platitudes and raw numbers.

<!-- Internal tool map: 10xmemory mode list/search/add, 10xmemory.knowledge. -->
