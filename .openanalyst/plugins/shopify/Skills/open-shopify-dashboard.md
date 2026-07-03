---
id: open-shopify-dashboard
name: Open Shopify Dashboard
whenToUse: When the user wants to open, refresh, or be walked through the Shopify plugin dashboard — credentials, KPI strip, charts, action matrix, recommendation queue, recent questions.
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

Default agent: `shopify-growth-analyst`.

Open or explain the Shopify plugin dashboard surface. The on-canvas dashboard is composed by the companion `store-dashboard` skill — this skill is the chat-side hand-off + readiness summary.

## Steps

1. **Readiness** — `shopify.connection_status`. If disconnected, run `connect-shopify` first.
2. **Snapshot read** — `shopify.summary`, `shopify.list_products`, `shopify.action_matrix`, `shopify.list_questions`, `shopify.list_events`, `shopify.campaign_imports`, `shopify.data_version`.
3. **Tell the user** what the plugin dashboard shows: KPI strip (revenue / orders / AOV / low-stock / customers / campaign files), trend chart, AI action matrix, recommendation queue, product/customer/campaign tables, recent question history.
4. **Switch focus** — if the user picks a focus or range, call `shopify.set_focus { focus, rangeDays }` (focus ∈ overview|revenue|products|customers|campaigns|actions; rangeDays ∈ 7|30|90) — no refetch needed.
5. **Compose canvas** — if the user wants the on-canvas dashboard rendered or refreshed, invoke the companion `store-dashboard` skill (`shopify.compose_resolve` → `shopify.compose_dashboard`).

## Output

A short chat summary of current readiness + a pointer to the Dashboard / Canvas route in the plugin app. Don't dump KPIs unless the user asked.

## Boundaries

- This skill never invents numbers — every KPI comes from the persisted snapshot.
- For deeper diagnostics, route to `daily-revenue-brief` or `diagnose-revenue-drop`.
