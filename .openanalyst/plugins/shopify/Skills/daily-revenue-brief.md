---
id: daily-revenue-brief
name: Daily Revenue Brief
whenToUse: When the user asks for a daily, weekly, or period Shopify revenue brief — "how did we do yesterday", "weekly revenue summary", "give me the brief for last 7 days".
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

Default agent: `shopify-growth-analyst`.

Build the daily Shopify revenue brief from Shopify data plus imported campaign files.

## Steps

### Memory Preload

Before building the brief, pull prior context automatically (reads — no confirmation needed):

1. **Prior briefs** — `10xmemory` with `mode:"search"`, query for "daily revenue brief" or "weekly revenue summary" to find the most recent briefs. Note the last period's headline revenue, orders, AOV, and any open action items.
2. **Baseline metrics** — `10xmemory` with `mode:"search"`, query for "revenue baseline" or "KPI snapshot" to pull stored comparison points. If none exist, note that this brief will establish the first baseline.
3. **Action plan carryover** — `10xmemory` with `mode:"search"`, query for "action plan" or "recommended decisions" to surface any outstanding actions from prior briefs that still need measurement.

1. **Readiness** — `shopify.connection_status`. If disconnected, run `connect-shopify` instead.
2. **Snapshot freshness** — `shopify.summary` and `shopify.data_version`. If the snapshot is stale, run the companion `shopify-sync` skill once. Use `shopify.dashboard` filters or targeted Admin GraphQL date queries for the requested reporting window.
3. **Period comparison** — compare the requested period against the prior comparable period. Use `shopify.summary` for headline KPIs and `shopify.admin_graphql` for prior-period queries (e.g. `orders(query:"created_at:>=<since> AND created_at:<=<until>")`).
4. **Campaign overlay** — `shopify.campaign_imports` to pull ad-spend / channel exports from `data/imports`. Tag each campaign with revenue / orders / AOV / region signal from Shopify.
5. **Product mix & risks** — `shopify.list_products`, `shopify.action_matrix` for low-stock, draft risk, and the prioritised action set.
6. **Output** — produce `Templates/executive-brief.md` shape: Headline → KPI Movement table → Top Drivers → Risks → Opportunities → Recommended Decisions → Missing Data → Dry-run proposals (none confirmed). Save to `reports/` only if the user asks for a file.

### Memory Write-Back

After the brief is complete, prepare the memory saves. Do NOT call any memory write tools yet — show the user a confirmation summary first.

1. **Compile the payload.** Distill the brief into durable memory entries:
   - **Brief snapshot** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Revenue Brief — 2026-06-12 (last 7d)"`. Content: headline revenue / orders / AOV with vs-prior-period deltas, top 3 drivers, top risk, top opportunity. Metadata: `{ source:"daily-revenue-brief", dateRange, confidence }`.
   - **Baseline update** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Revenue Baseline — Jun 2026"`. Content: current-period KPIs (revenue, orders, AOV, spend, MER, ROAS) formatted as a comparison anchor. Supersede the prior baseline memory if one was found during preload.
   - **Action plan** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Action Plan — Jun 12 2026"`. Content: recommended decisions with owner, expected impact, and measurement metric for each. Supersede the prior action plan if one was found during preload.

2. **Show confirmation summary.** Display before any memory write:
   - "1 brief snapshot (Revenue Brief — <date>, <period>)"
   - "1 baseline update (Revenue Baseline — <month>, supersedes prior: <yes/no>)"
   - "1 action plan (Action Plan — <date>, supersedes prior: <yes/no>)"
   - Then ask: _"Save the above to Memory? Reply yes to save, no to skip, or tell me what to change."_

3. **On yes** — call `10xmemory` with `mode:"add"` for each entry. Report back what was saved.
4. **On no or changes** — hold off. If the user asks for changes, revise and re-show.

## Output rule

Date range / source list / movement / drivers / recommendation / confidence / missing data / next action. Keep leadership-readable.

## Boundaries

- Memory reads are automatic — no confirmation needed. Memory writes are gated on explicit user approval. Never call `10xmemory` with `mode:"add"` until the user confirms the summary.
