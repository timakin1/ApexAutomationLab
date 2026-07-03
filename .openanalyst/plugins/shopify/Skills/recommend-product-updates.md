---
id: recommend-product-updates
name: Recommend Product Updates
whenToUse: When the user wants per-product update proposals — title, description, tag, SEO, metafield, pricing, or merchandising changes — with evidence and dry-run-ready payloads.
componentIds: [display.heading, display.status-chip, composite.result-card]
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

Recommend Shopify product title / description / tag / SEO / metafield / pricing / merchandising updates. Read first, then propose with evidence; do not write to Shopify unless the user approves a dry-run payload.

## Steps

1. **Identify target products** — either via `product-opportunity-map` ranking or a user-supplied title / handle / SKU / ID. For user-supplied identifiers, run `shopify.search_products` first so products outside the cached snapshot are still found.
2. **Read current state** — `shopify.get_product` for cached row; `shopify.admin_graphql` or `shopify.admin_request` for fresh detail (descriptionHtml, images & alt text, tags, SEO title / meta description, metafields, variants, pricing, collections).
3. **Evidence per recommendation** — for each proposed update record:
   - Evidence (revenue trend, low CTR, missing alt text, tag inconsistency, SEO gap, competitor signal, customer review pattern)
   - Current value (verbatim)
   - Proposed value
   - Expected effect (e.g. +CTR, +rank, +conversion, +feed eligibility)
   - Risk (visibility, SEO, pricing perception)
   - Verification metric (what proves it worked, when to re-check)
4. **Cluster** — group related changes per product (e.g. retitle + meta description + tag) so the dry-run is one cohesive payload.
5. **Hand off to dry-run** — route to `shopify-update-dry-run` with the prepared `shopify.admin_graphql` or `shopify.admin_request` payload(s).

## Output

Use `Templates/product-update-proposal.md` per product, with the proposed payload JSON inline. Do not set `confirmed:true` until the exact payload is approved.
