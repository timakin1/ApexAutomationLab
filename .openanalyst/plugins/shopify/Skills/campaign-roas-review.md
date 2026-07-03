---
id: campaign-roas-review
name: Campaign ROAS Review
whenToUse: When the user wants post-campaign ROAS / MER / CAC review, spend-vs-revenue reconciliation, or budget allocation decisions across completed campaigns.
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

Default agent: `shopify-campaign-analyst`.

Review Shopify campaign spend, ROAS, MER, CAC, product fit, and budget allocation. Compare imported campaign files against Shopify revenue for the same period.

## Steps

1. **Readiness** — `shopify.connection_status` → if disconnected, `connect-shopify`.
2. **Pull campaign evidence** — `shopify.campaign_imports` lists every campaign export under `data/imports`. Read each file (CSV/TSV/XLSX/JSON) into memory.
3. **Pull Shopify side** — for the same date window:
   - `shopify.admin_graphql` orders with `query:"created_at:>=<since> AND created_at:<=<until>"`, grouping by `customerJourneySummary.utmSource` / `utmCampaign` / `utmMedium`.
   - `shopify.list_products` for product affinity per campaign tag.
   - `shopify.summary` for the period headline.
4. **Reconciliation** — for each campaign row: spend → Shopify-attributed revenue → orders → ROAS → MER → CAC → AOV. Flag mismatches where the campaign file claims revenue not supported by Shopify orders (UTM gap, attribution model difference, platform-reported vs sales-of-record).
5. **Decision table** — rank campaigns by spend → revenue support → ROAS → product fit → segment/region signal → recommended budget move (Scale / Hold / Reduce / Pause / Test / Investigate).
6. **Output** — produce `Templates/campaign-review.md`: Scope / Data Sources / Summary / Campaign Table / Winners / Wasted Spend / Surprising Patterns / Product & Region Notes / Budget Recommendations / Data Gaps.

## Evidence rule

Never treat a campaign file as truth for revenue unless Shopify orders support the same timing, product, region, or customer segment signal. Tag every mismatch as `unsupported attribution` and recommend the next validation step.
