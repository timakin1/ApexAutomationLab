---
id: shopify-full-catalog-product-search
name: Shopify Full Catalog Product Search
whenToUse: When the user asks to find, verify, inspect, or update a Shopify product by title, handle, SKU, vendor, tag, status, or Shopify product ID, especially when the product is missing from the Products page snapshot or first 100 results.
componentIds: [display.status-chip, composite.result-card]
memoryScopes: [project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Find Shopify products from the live store catalog, not only the local snapshot.

1. Call `shopify.connection_status`. If disconnected, stop and ask the user to connect Shopify in the Account tab.
2. Use `shopify.search_products { query, first }` for product lookup. It is token-backed, live, and paginated; it can find products beyond the cached snapshot.
3. Match against product ID, title, handle, vendor, status, product type, tags, variant ID, and variant SKU. For numeric Shopify IDs, pass the ID as the query.
4. Do not treat `shopify.list_products` as the full catalog. It is useful for dashboard/snapshot context only.
5. For richer detail after a product is found, use `shopify.admin_graphql` or `shopify.admin_request { method:"GET", path:"products/<id>.json" }` as needed. Keep raw Admin tokens server-side.
6. For writes, show the exact payload and wait for explicit approval before using `confirmed:true`.
