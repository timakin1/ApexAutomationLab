---
id: mobile-thumb-zone-buy-box-audit
name: Mobile Thumb-Zone Buy Box Audit
whenToUse: When the user wants to QA a Shopify mobile PDP buy box for one-handed paid traffic shoppers, sticky CTA behavior, tap targets, payment buttons, and layout stability.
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

Audit the mobile product detail page buy box and produce a conversion-readiness brief. Separate Shopify-verifiable checks from visual/browser evidence and analytics evidence.

## Required inputs

- Product URL, product handle, or product ID
- Primary paid-traffic promise or campaign angle, if this is for an ad landing path
- Mobile screenshots, browser QA output, or page HTML evidence
- Analytics, heatmap, or funnel evidence if the user wants performance validation
- Offer, shipping, returns, trust, and payment button requirements

## Verification flow

1. **Connection** - check `shopify.connection_status`; if disconnected, stop and route the user to connect Shopify.
2. **Product truth** - use `shopify.get_product`, `shopify.search_products`, or `shopify.admin_graphql` for status, inventory, price, variants, media, SEO, and online-store URL.
3. **Theme/page evidence** - inspect live page HTML or imported screenshots for product form, `/cart/add`, variant controls, accelerated checkout, sticky add-to-cart, cart drawer, image priority, and layout shift risks.
4. **Thumb-zone checks** - verify sticky CTA reachability, tap target sizing, variant selector proximity, price/offer visibility, safe-area handling, and whether critical decisions fit before the CTA.
5. **Paid traffic path** - map ad promise to PDP evidence: product shown, headline/title, price, offer, trust, shipping/returns, review/social proof, CTA.
6. **Tracking caveat** - do not claim GA4, Meta, TikTok, GTM, or heatmap validation unless evidence exists in `data/imports`.
7. **Write path** - route theme, product, metafield, or discount changes through `shopify-update-dry-run`.

## Output

Use `Templates/mobile-thumb-zone-buy-box-audit.md`: tested URL, evidence inventory, buy-box checklist, thumb-zone issues, funnel tracking gaps, prioritized fixes, and verification plan.

## Boundaries

- Mark browser-only or screenshot-only findings as visual QA, not Shopify API facts.
- Do not edit theme code directly from this skill.
- Do not claim paid-traffic conversion impact without funnel evidence.
- Do not call `confirmed:true`; dry-run first, then stop for approval.
