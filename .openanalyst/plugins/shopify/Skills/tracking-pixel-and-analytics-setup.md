---
id: tracking-pixel-and-analytics-setup
name: Tracking, Pixel & Analytics Setup
whenToUse: When the user wants a strict tracking / UTM / pixel / GA4 / GTM / Events Manager QA report for a campaign, landing page, or analytics setup — what is verified by Shopify, what is verified by imported evidence, and what cannot be verified live.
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

Default agent: `shopify-analytics-operations-agent`.

Produce a strict evidence-based tracking QA report for a campaign, landing page, or analytics setup.

## Required inputs

- Campaign / page / experience under review, date range, channels covered
- Expected UTM scheme, event checklist, landing-page URLs, conversion goals, owner
- Imported evidence in `data/imports`: GTM export notes, GA4 event exports, Meta Pixel / Events Manager screenshots, browser pixel test screenshots, UTM maps, platform diagnostics, QA checklists
- Shopify order / customer / product data when available

## Verification flow

1. **Shopify side** — `shopify.admin_graphql` to inspect orders' `customerJourneySummary.utm*` fields, `customerJourneySummary.firstVisit.landingPage`, `customerJourneySummary.lastVisit.referrerUrl`; `shopify.admin_rest` for source-name on orders.json.
2. **External evidence** — `shopify.campaign_imports` to inventory imported diagnostics and screenshots.
3. **Classify every check** as exactly one of: `confirmed by Shopify`, `confirmed by imported evidence`, `missing proof`, `contradictory evidence`, `cannot verify live from this project`.
4. **Severity** — assign by conversion risk / reporting risk / spend risk / launch dependency.
5. **Never claim** live validation of GTM / GA4 / Meta Pixel / Klaviyo / HubSpot / ad-platform APIs. If proof is not imported, write `cannot verify live from this project` and list the required evidence.

## Output

Use `Templates/tracking-qa-report.md`: scope, evidence inventory, UTM coverage, Shopify-verifiable checks, external evidence checks, event/source issue log, source attribution check, tracking confidence by channel, missing proofs, recommended actions, confidence + caveats.

## Boundaries

- Read-only. This skill never writes pixel code, GTM containers, or GA4 events.
