---
id: product-opportunity-map
name: Product Opportunity Map
whenToUse: When the user wants the product / collection / inventory / merchandising opportunity ranking — "what products should I push", "where are the merchandising gaps", "rank our catalog by opportunity".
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

Default agent: `shopify-merchandising-agent`.

Find product, collection, inventory, and merchandising opportunities from Shopify data.

## Steps

1. **Readiness & snapshot** — `shopify.connection_status` then `shopify.summary`. Refresh via the companion `shopify-sync` skill if stale.
2. **Catalog scan** — use `shopify.list_products` for snapshot/dashboard context, and `shopify.search_products` whenever the user names a product, SKU, handle, tag, or ID that may sit outside the cached snapshot. For top-N candidates, use `shopify.get_product` for cached rows and `shopify.admin_graphql` / `shopify.admin_request` for richer live detail: descriptions, images, tags, SEO fields, metafields.
3. **Signal stack** — for each product compute / pull:
   - Revenue, order count, AOV contribution (from `shopify.admin_graphql` aggregating orders by product)
   - Inventory risk (low / out / overstock — already in `shopify.action_matrix`)
   - Discount dependency (orders with `discountApplications`)
   - Campaign fit (cross-reference `shopify.campaign_imports`)
   - Content / page-update opportunity (missing alt text, weak title, empty SEO, missing tags)
4. **Rank & recommend** — sort by leverage (revenue × opportunity gap × inventory health). For each, state the recommended action class: PDP polish / collection move / discount adjust / campaign push / restock / discontinue.
5. **Output** — concise opportunity ranking. For specific PDP rewrites, hand off to `recommend-product-updates`. Use `Templates/product-update-proposal.md` per recommended change.

## Boundaries

- Read-only. Every concrete write is routed through `shopify-update-dry-run`.
