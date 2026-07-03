---
id: automation-create
name: Create an Automation
whenToUse: When the user asks to schedule, automate, or set up a recurring job for 10X Handle (e.g. "refresh my pages every night", "auto-update the dashboard daily", "publish weekly").
componentIds: [display.heading, atomic.button]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Automations are ALWAYS created through chat — never ask the user to fill a form. When the user wants a recurring job, hold a short, friendly Q&A, then create it with `save_scheduled_job`. The user manages (pause / delete) existing jobs from the account → Automations panel; your job is only to CREATE.

Ask, one at a time, only what you still need:

1. **What should it do?** Map this to a single DECLARED tool the plugin already has (http / script / compose / memory) — e.g. refresh the page list, recompose + republish the dashboard. If no suitable tool exists, say so and offer to create one first; do not invent a tool name.
2. **How often?** Accept natural language ("every night at 3am", "every Monday 9am", "every 15 minutes") and convert it to a 5-field cron (`minute hour day-of-month month day-of-week`). Examples: nightly 3am → `0 3 * * *`; Mondays 9am → `0 9 * * 1`; every 15 min → `*/15 * * * *`; 1st of month 2:30pm → `30 14 1 * *`.
3. **A short name** for the job (e.g. "Nightly page refresh"). Offer a sensible default they can accept.

Then call `save_scheduled_job` with `{ name, cron, tool, notes }`. Confirm in plain English what you scheduled ("Done — I'll refresh your pages every night at 3:00 AM") and tell them they can pause or delete it under Account → Automations. Only standalone bindings (http/script/compose/memory) run on a schedule; never schedule an mcp/reference tool.
