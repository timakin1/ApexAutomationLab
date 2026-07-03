---
id: post-purchase-usage-accelerator
name: Post-Purchase Usage Accelerator
whenToUse: When the user wants a product-specific first-success email/SMS flow after order, fulfillment, or delivery to reduce support, returns, and slow repeat purchase.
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

Default agent: `shopify-lifecycle-crm-agent`.

Create a first-success usage plan for buyers after purchase or delivery. Shopify can prove product/order/customer context; ESP, SMS, and delivery-readiness require imported evidence or connected tools.

## Required inputs

- Product, product type, collection, SKU, or order cohort
- Trigger preference: order placed, fulfilled, delivered, or manual import date
- Usage window, first-success definition, support/return risk, and repeat-purchase goal
- Email/SMS platform evidence from `data/imports`, if send readiness is in scope
- Product instructions, care notes, warranty, installation, compatibility, or support FAQ data

## Verification flow

1. **Connection** - check `shopify.connection_status`; stop if disconnected.
2. **Product content** - read titles, descriptions, media, variants, product type, tags, and metafields with `shopify.admin_graphql` or cached product tools.
3. **Order cohort** - use orders and fulfillment status to identify eligible buyers. If `deliveredAt` or tracking data is missing, time from fulfillment and mark delivery timing as approximate.
4. **Consent** - check email/SMS consent fields where available. Do not propose SMS execution if SMS consent is absent or unknown.
5. **First-success plan** - build a sequence by product category: setup, first use, care, troubleshooting, cross-sell, review handoff.
6. **Send readiness** - use `shopify.campaign_imports` for ESP/CRM evidence. If none exists, output content and integration requirements only.
7. **Write path** - route customer metafields, product usage metafields, webhooks, or draft test records through `shopify-update-dry-run`.

## Output

Use `Templates/post-purchase-usage-plan.md`: cohort definition, trigger, sequence map, message copy, product metadata gaps, consent/readiness status, integration needs, and measurement.

## Boundaries

- Do not claim emails or SMS are scheduled unless ESP evidence proves it.
- Do not use delivery-based timing unless delivery/tracking evidence exists.
- Do not call `confirmed:true`; dry-run first, then stop for approval.
