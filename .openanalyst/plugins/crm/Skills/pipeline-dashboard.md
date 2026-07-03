---
id: pipeline-dashboard
name: Pipeline Dashboard
whenToUse: When the user asks to build, refresh, or redesign the CRM pipeline dashboard from chat.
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

Compose CRM's own dashboard from real OA-03 CRM data.

1. Read `Index.md`, then `crm.view`.
2. Use real `opportunity`, `company`, and `person` rows to compute KPIs and lists.
3. Call `crm.compose_dashboard` only if it is visible.
4. If the compose tool is absent, return the analysis and say the dashboard compose tool is unavailable in this session.

Boundaries:
- The CRM dashboard is CRM-owned. Do not publish it as a CRM app.
- Select existing components only; do not generate new component code inside this skill.
