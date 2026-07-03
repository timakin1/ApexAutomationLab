---
id: calendar-dashboard
name: Calendar Dashboard
whenToUse: When the user asks to build, refresh, or redesign the marketing calendar canvas from chat.
componentIds: [display.heading, display.kpi-stat, display.status-chip, composite.result-card]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Compose the Marketing Calendar canvas for the planned schedule.

1. Refresh data with marketing.summary and marketing.list_entries for the window the user named (default this month).
2. Call marketing.compose_calendar with the user's request to select pool components and map them:
   - display.heading for the calendar title,
   - display.kpi-stat tiles for planned / in progress / published,
   - composite.result-card per upcoming entry ordered by start date, with a display.status-chip for its status.
3. Present the result; the canvas is isolated to Marketing Calendar only.

Boundaries:
- Select existing pool components only — never generate component code.
