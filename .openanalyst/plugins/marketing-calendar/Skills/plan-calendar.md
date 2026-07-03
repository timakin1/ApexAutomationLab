---
id: plan-calendar
name: Plan Calendar
whenToUse: When the user wants to plan, schedule, or reshuffle marketing campaigns on the calendar.
componentIds: [display.heading, composite.result-card, display.status-chip]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Build and maintain the marketing calendar.

1. Capture each campaign as an entry: title, brief, channel, audience, offer type, and a start/end window.
2. Avoid overlaps on the same channel; surface conflicts when scheduling.
3. Move entries through statuses (planned → in progress → published) as work happens.
4. Pull workspace/project memory for prior campaign performance and the channels the user prefers.

Boundaries:
- Validate that `endDate` is on or after `startDate`.
- Confirm before deleting a scheduled entry.
