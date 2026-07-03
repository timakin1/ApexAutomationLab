---
id: checkout-bump-opportunity
name: Checkout Bump Opportunity
whenToUse: When the user wants to find one low-friction Shopify cart or checkout add-on using order history, AOV, inventory, product fit, and safe-write guardrails.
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

Find the best checkout bump or cart add-on opportunity. The output must be evidence-led and must not install, edit theme code, create discounts, or set metafields without the `shopify-update-dry-run` approval path.

## Required inputs

- Target date range and bump cap, defaulting to 20% of AOV unless the user changes it
- Shopify products, variants, inventory, prices, product types, collections, and online-store URLs
- Shopify orders and line items for AOV, product mix, and co-purchase signals
- Margin or COGS data if the user wants incremental profit, otherwise mark margin as missing
- Existing product metafields for compatibility, accessory, care, bundle, or bump-candidate data

## Verification flow

1. **Connection** - check `shopify.connection_status`; if disconnected, stop and route the user to connect Shopify.
2. **AOV spine** - use `shopify.admin_graphql` or synced order data to calculate orders, revenue, AOV, line-item mix, discount exposure, and multi-item orders.
3. **Candidate screen** - list active, in-stock products below the cap. If none exist at 20% AOV, report the nearest price thresholds instead of forcing a weak candidate.
4. **Fit screen** - rank candidates by product type fit, co-purchase evidence, inventory, low friction, shipping risk, brand fit, and margin availability.
5. **Placement** - recommend cart drawer / pre-checkout / checkout extension only after checking theme and platform constraints.
6. **Measurement** - define incremental profit per checkout session, attach rate, AOV lift, refund/return impact, and discount overlap.
7. **Write path** - route product metafields, discount setup, draft orders, theme edits, or checkout changes through `shopify-update-dry-run`.

## Output

Use `Templates/checkout-bump-opportunity-report.md`: evidence snapshot, cap math, candidate table, winner, blocked reasons, placement, dry-run payloads if needed, and measurement plan.

## Boundaries

- Do not rely on Shopify native recommendations alone; verify candidate price and fit against the bump cap.
- Do not claim profit lift unless margin/COGS evidence is present.
- Do not call `confirmed:true`; dry-run first, then stop for approval.
