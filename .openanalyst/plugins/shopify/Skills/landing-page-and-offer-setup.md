---
id: landing-page-and-offer-setup
name: Landing Page & Offer Setup
whenToUse: When the user wants to QA a Shopify campaign landing page and offer — page structure, message match, offer logic, launch blockers, screenshot evidence.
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

Default agent: `shopify-campaign-operations-agent`.

Produce a landing-page readiness brief and launch blocker report for a Shopify campaign destination.

## Required inputs

- Landing page URL, Shopify handle, draft page, product page, or collection destination
- Campaign promise, copy doc, offer spec, promoted products, conversion goal
- Screenshots or page QA notes for desktop and mobile when live inspection is unavailable
- Tracking checklist, UTM map, imported pixel or analytics evidence in `data/imports`

## Verification flow

1. **Shopify side** — `shopify.list_products`, `shopify.get_product`, `shopify.admin_graphql` for: product availability, price, inventory, collection membership, discount scope, destination page context (where accessible).
2. **External evidence** — `shopify.campaign_imports` to pull screenshots, copy docs, offer specs, tracking checklists from `data/imports`.
3. **Separate** page setup planning from verified launch readiness.
4. **Block explicitly** when required proof is missing — especially screenshots, URL, offer spec, or tracking evidence.
5. **Do NOT claim** live pixel / GA4 / GTM / ad-platform validation unless the user supplied explicit external evidence.
6. **Message match table** — campaign promise → page evidence per element (headline / offer / CTA / product shown / mobile above-fold).
7. **Shopify-verifiable checks** — destination exists, products active, price/compare-at match offer, inventory supports campaign traffic, discount scope/expiry align.
8. **External evidence checks** — desktop & mobile visual QA, copy/offer match, UTM destination map, tracking/pixel proof.
9. **Writes** — if a price/discount/handle change is needed, route through `shopify-update-dry-run`.

## Output

Use `Templates/landing-page-brief.md`. Always close with page readiness summary: status / confidence / Shopify-verified / external evidence reviewed / planned but not verified / cannot verify live / next action.
