---
id: existing-catalog-cleanup-and-enrichment
name: Existing Catalog Cleanup & Enrichment
whenToUse: When the user wants to audit the existing Shopify catalog for weak data, bad tags, missing attributes, or enrichment opportunities, and produce a prioritised cleanup plan.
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

Default agent: `shopify-catalog-operations-agent`.

Profile the current catalog for missing, inconsistent, or low-value fields. Prioritise products by commercial impact, propose cleanup clusters, and convert approved fixes into dry-run payloads when the operator wants implementation.

## Steps

1. **Catalog context** — `shopify.list_products` for snapshot/dashboard rows, and `shopify.search_products` for live product lookup by title, handle, SKU, tag, vendor, status, or ID. For richer detail on the top N (default 50, sorted by revenue contribution where available), use `shopify.admin_graphql` or `shopify.admin_request` to pull descriptionHtml, images (alt text), metafields, SEO fields, tags.
2. **Enrichment scorecard** — count complete vs incomplete for each field: title, description, images, SEO, tags, metafields, category, GTIN.
3. **Priority list** — rank products by `impact × gap size` (impact = recent revenue / order count from `shopify.admin_graphql`; gap = number of empty critical fields).
4. **Tag & taxonomy issues** — duplicate tags, deprecated product types, inconsistent vendor names.
5. **Feed errors** — pull Merchant Center / Meta disapprovals from `shopify.campaign_imports` if present.
6. **Cluster proposed changes** — safe bulk changes (e.g. fill empty alt text from product title) vs risky edits requiring individual approval (e.g. retitle a top-revenue product).
7. **Before/after impact** — expected improvement + verification metric.
8. **Implementation** — for any actual write, hand off to `shopify-update-dry-run`. Use `shopify.admin_graphql` or `shopify.admin_request`.

## Output

Use `Templates/catalog-enrichment-report.md`. Always close with confidence, missing data, next action.
