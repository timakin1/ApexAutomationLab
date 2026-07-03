---
id: marketing-reporting-and-executive-dashboard
name: Marketing Reporting & Executive Dashboard
whenToUse: When the user wants the period marketing performance narrative — a normalized, executive-ready summary plus dashboard-oriented outputs across Shopify, campaigns, products, customers, and inventory.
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

Default agent: `shopify-growth-analyst` (analytics narrative authored with `shopify-analytics-operations-agent`).

Build a marketing performance narrative and executive dashboard view across Shopify, campaigns, products, customers, and inventory.

## Steps

### Memory Preload

Before building the narrative, pull prior context automatically (reads — no confirmation needed):

1. **Prior executive briefs** — `10xmemory` with `mode:"search"`, query for "executive brief" or "marketing performance narrative" to find the most recent period summaries. Note the last period's headline KPIs, channel performance, and open recommendations.
2. **KPI history** — `10xmemory` with `mode:"search"`, query for "revenue baseline" or "KPI snapshot" to pull stored benchmarks. Use these as the trend comparison anchor.
3. **Product/campaign memory** — `10xmemory` with `mode:"search"`, query for "product winner" or "campaign decision" to surface prior product-mix and channel findings for continuity.

1. **Snapshot freshness** — `shopify.summary`, `shopify.data_version`. Refresh via `shopify-sync` if stale, then use `shopify.dashboard` filters or targeted Admin GraphQL queries for the report period.
2. **KPI table** — Revenue, Orders, AOV, total ad spend, MER, ROAS (blended), new customers, repeat rate, refund rate. Pull spend from `shopify.campaign_imports`; pull Shopify KPIs from `shopify.summary` and `shopify.admin_graphql` for prior-period comparison.
3. **Channel performance** — channel × spend × revenue × ROAS × notes.
4. **Product winners & losers** — top movers (positive and negative) with the driver attribution.
5. **Anomalies & caveats** — anything that changes the read of the numbers (attribution gap, data outage, late refunds).
6. **Recommended actions** — priority × action × owner × expected impact.
7. **Dashboard render** — if the user wants the on-canvas view, hand off to the companion `store-dashboard` skill (`shopify.compose_resolve` → `shopify.compose_dashboard`).

### Memory Write-Back

After the narrative is complete, prepare the memory saves. Do NOT call any memory write tools yet — show the user a confirmation summary first.

1. **Compile the payload.** Distill the report into durable memory entries:
   - **Executive brief snapshot** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Marketing Performance — Jun 2026 (Month to Date)"`. Content: headline KPIs (revenue, orders, AOV, MER, ROAS) with vs-prior deltas, top channel performer, top product winner/loser, top risk, top recommendation. Metadata: `{ source:"marketing-reporting-and-executive-dashboard", period, confidence }`.
   - **Channel performance registry** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Channel Performance — Jun 2026"`. Content: per-channel spend/revenue/ROAS with trend direction. Supersede prior registry if found.
   - **Action plan** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Action Plan — Jun 12 2026"`. Content: prioritized recommended actions with owner, expected impact, and measurement metric. Supersede prior action plan if found.

2. **Show confirmation summary.** Display before any memory write:
   - "1 executive brief snapshot (Marketing Performance — <period>, revenue: <X>)"
   - "1 channel performance registry (<N> channels, supersedes prior: <yes/no>)"
   - "1 action plan (<N> actions, supersedes prior: <yes/no>)"
   - Then ask: _"Save the above to Memory? Reply yes to save, no to skip, or tell me what to change."_

3. **On yes** — call `10xmemory` with `mode:"add"` for each entry. Report back what was saved.
4. **On no or changes** — hold off. If the user asks for changes, revise and re-show.

## Output

Use `Templates/marketing-dashboard-brief.md`. Always include overall confidence, missing sources, next reporting date.

## Evidence rule

Flag every data-quality caveat early. Do not claim live validation of GA4 / GTM / Pixel / ESP / CRM — if attribution model differs from Shopify, say so.

## Boundaries

- Memory reads are automatic — no confirmation needed. Memory writes are gated on explicit user approval. Never call `10xmemory` with `mode:"add"` until the user confirms the summary.
