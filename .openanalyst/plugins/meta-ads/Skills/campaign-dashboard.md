---
id: campaign-dashboard
name: Campaign Dashboard
whenToUse: When the user asks to build, refresh, or redesign the Meta Ads dashboard from chat.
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

Compose the Meta Ads canvas for the connected ad account.

1. Refresh live data with meta_ads.summary and meta_ads.list_campaigns before composing if it looks stale.
2. Pull workspace/project memory for prior campaign decisions and target KPIs.
3. Call meta_ads.compose_dashboard with the user's request to select pool components and map them:
   - display.heading for the account title,
   - display.kpi-stat tiles for spend / ROAS / CPA,
   - composite.result-card per top campaign, with a display.status-chip for its status.
4. Present the result; the canvas is isolated to Meta Ads only.

Boundaries:
- Select existing pool components only — never generate component code.
- Budget or campaign-state writes stay confirmation-gated.
