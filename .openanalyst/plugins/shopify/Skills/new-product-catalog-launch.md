---
id: new-product-catalog-launch
name: New Product Catalog Launch
whenToUse: When the user is launching a new Shopify product or collection and wants the launch-readiness checklist - content, merchandising metadata, collection placement, image readiness, search visibility, ad-feed usefulness.
componentIds: [display.heading, display.status-chip, composite.result-card, display.empty-state]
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

Launch a new Shopify product or collection with merchandising, feed, and
launch-readiness checks.

## Steps

1. **Inputs** - collect handle, title, product type, vendor, tags, target collections, launch date, and primary channels.
2. **Inspect current state** - use `shopify.search_products`, `shopify.get_product`, and `shopify.admin_graphql` to check drafts, current fields, and handle availability.
3. **Content readiness** - title naming convention, description, image set, alt text, SEO title/meta description, variant naming.
4. **Structured data** - product category, required metafields, GTIN/barcode, ad-campaign custom labels.
5. **Feed readiness** - product type, Google category, Merchant Center blockers, Meta catalog attribute completeness.
6. **Inventory & pricing** - price, compare-at, inventory tracked/quantity, fulfillment policy.
7. **Collection & merchandising** - placement in correct automated/manual collections, sort order, featured position.
8. **Launch blockers table** - list every gap with owner and due date.
9. **If a live Shopify change is needed** - hand off to `shopify-update-dry-run` and stop at dry-run until approved.

## Output

Use `Templates/catalog-launch-checklist.md`. Fill every checkbox honestly; leave blockers in the blockers table.
