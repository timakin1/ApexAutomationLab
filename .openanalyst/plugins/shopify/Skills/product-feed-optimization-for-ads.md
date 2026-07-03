---
id: product-feed-optimization-for-ads
name: Product Feed Optimization for Ads
whenToUse: When the user wants to improve product feed quality for Google Merchant Center, Meta catalog, Shopping campaigns, or dynamic ads — disapprovals, weak titles, missing attributes, custom-label planning.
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

Default agent: `shopify-feed-operations-agent`.

Improve feed quality for Google Merchant Center, Meta catalog, Shopping, and dynamic ads. Read Shopify product data plus any feed diagnostics imported under `data/imports`.

## Steps

1. **Catalog read** — `shopify.list_products` for snapshot context, `shopify.search_products` for live lookup outside the snapshot, and selective `shopify.admin_graphql` / `shopify.admin_request` for titles, descriptions, images, GTINs, product type, vendor, metafields.
2. **Feed diagnostics** — `shopify.campaign_imports` lists Merchant Center disapproval exports and Meta catalog issue reports under `data/imports`. Read each.
3. **Feed health summary** — count by issue type: disapproved / limited visibility / missing required attribute / weak title / missing GTIN / wrong category. Estimate revenue at risk using recent order volume per affected product.
4. **Priority fixes table** — per product: issue → current value → proposed value → impact.
5. **Custom labels plan** — labels by segment (e.g. `bestsellers`, `low_margin`, `new_in`, `clearance`) → products → purpose for ad bidding.
6. **Campaign implications** — products paused / capped due to feed issues, budget protected by fixes, recommended next campaign action.
7. **Implementation** — safe attribute updates (metafields, tags) vs Shopify product edits requiring dry-run. Route every write through `shopify-update-dry-run` using `shopify.admin_graphql` or `shopify.admin_request`.

## Output

Use `Templates/feed-optimization-report.md`. Include confidence and missing data.

## Evidence rule

Never claim Merchant Center / Meta catalog state from Shopify data alone — disapprovals must come from imported diagnostics.
