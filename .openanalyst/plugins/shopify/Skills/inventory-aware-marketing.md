---
id: inventory-aware-marketing
name: Inventory-Aware Marketing
whenToUse: When the user wants inventory-driven channel decisions - low stock, restock, overstock, out of stock, preorder, discontinued - and the marketing actions that should follow.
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

Default agent: `shopify-optimization-operations-agent`.

Recommend marketing and merchandising actions based on stock state and product
availability.

## Steps

1. **Stock signals** - use `shopify.action_matrix` and `shopify.list_products`; for deeper inventory detail use `shopify.admin_graphql` or `shopify.admin_request` against the active Shopify store credential.
2. **Demand context** - recent revenue, order velocity, and ad spend behind each affected product from `shopify.campaign_imports` plus Admin API order reads.
3. **State classification** - for each affected SKU: Low stock / Out of stock / Back in stock / Overstock / Discontinued / Preorder.
4. **Action matrix** - by channel: current action, recommended action, urgency, owner.
5. **Risky promotion warnings** - products to exclude from active ads, campaigns to pause/cap, messaging to update.
6. **Restock / overstock plan** - restock ETA, back-in-stock flow trigger, overstock offer/bundle.
7. **Shopify updates** - anything that changes a product goes through `shopify-update-dry-run`.

## Output

Use `Templates/inventory-marketing-plan.md`. Always include stock-data freshness, missing data, next check date.
