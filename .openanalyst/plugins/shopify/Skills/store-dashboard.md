---
id: store-dashboard
name: Store Dashboard
whenToUse: When the user asks to build, refresh, or redesign the Shopify store dashboard/canvas from chat.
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

Compose the Shopify canvas dashboard for the connected store.

1. If the snapshot looks stale, run the `shopify-sync` skill or `shopify.sync` first. The dashboard reads from the persisted snapshot in `output/shopify/state/shopify.json`; never invent numbers.
2. Pull workspace/project memory for prior store decisions and the KPIs the user cares about.
3. Call `shopify.compose_resolve { intent }` to get the resolved block spec, then `shopify.compose_dashboard { intent }` to write the isolated Shopify canvas.
4. Use `shopify.set_focus` to switch focus/range without refetching. Present the result; the canvas is isolated to Shopify only.

Boundaries:

- Select existing pool components only; never generate component code.
- Any Shopify write stays confirmation-gated through `shopify.admin_graphql` or `shopify.admin_request` with `confirmed:true` only after user approval.
- Product Suite handles are not Shopify accounts.
