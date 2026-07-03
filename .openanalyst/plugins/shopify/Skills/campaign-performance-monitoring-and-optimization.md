---
id: campaign-performance-monitoring-and-optimization
name: Campaign Performance Monitoring & Optimization
whenToUse: When the user wants live campaign monitoring — compare active campaigns against product demand, feed quality, landing-page fit, stock signals — and end with Scale / Hold / Reduce / Rebuild / Investigate decisions.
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

Default agent: `shopify-optimization-operations-agent`.

Monitor live campaign movement and connect spend changes to product, inventory, feed, and page drivers. End with explicit optimisation decisions.

## Steps

### Memory Preload

Before the optimization review, pull prior context automatically (reads — no confirmation needed):

1. **Prior optimization reviews** — `10xmemory` with `mode:"search"`, query for "campaign optimization" or "Scale Hold Reduce" to find the last review's decisions. Note any campaigns flagged "Rebuild" or "Investigate" that need re-evaluation.
2. **Baseline ROAS / MER** — `10xmemory` with `mode:"search"`, query for "ROAS baseline" or "campaign baseline" to pull stored performance benchmarks. Use these as the vs-prior comparison anchor.
3. **Open optimizations** — `10xmemory` with `mode:"search"`, query for "optimization action plan" to surface any budget/bid/creative actions from the prior review that haven't been measured yet.

1. **Snapshot freshness** — `shopify.summary` + `shopify.data_version`. Refresh via companion `shopify-sync` if stale, then use `shopify.dashboard` filters or targeted Admin GraphQL date queries for the active monitoring window.
2. **Spend & revenue side-by-side** — `shopify.campaign_imports` for current-period spend exports; Shopify order revenue via `shopify.admin_graphql` grouped by `utmCampaign` / `utmSource`.
3. **Driver attribution** — for each campaign with movement: check feed quality (`product-feed-optimization-for-ads`), landing-page fit, inventory health (`shopify.action_matrix`), creative/offer status (from imports), audience hypothesis, attribution model caveats.
4. **Performance table** — campaign × spend × revenue × ROAS × orders × AOV × vs prior period.
5. **Decision per campaign** — Scale / Hold / Reduce / Rebuild / Investigate, with reason, expected impact, owner.
6. **Urgent actions** (this week) and **medium-term fixes** (next sprint).

### Memory Write-Back

After the optimization review is complete, prepare the memory saves. Do NOT call any memory write tools yet — show the user a confirmation summary first.

1. **Compile the payload.** Distill the review into durable memory entries:
   - **Review snapshot** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Campaign Optimization Review — Jun 12 2026"`. Content: period, total spend, total attributed revenue, blended ROAS/MER, top 3 campaign decisions with rationale. Metadata: `{ source:"campaign-performance-monitoring-and-optimization", period, confidence }`.
   - **Campaign decision registry** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Campaign Decisions — Jun 2026"`. Content: per-campaign decision (Scale/Hold/Reduce/Rebuild/Investigate) with spend delta, expected impact, and owner. Supersede prior registry if found.
   - **Optimization action plan** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Optimization Action Plan — Jun 12 2026"`. Content: urgent actions (this week) and medium-term fixes (next sprint) with owner and measurement metric. Supersede prior action plan if found.

2. **Show confirmation summary.** Display before any memory write:
   - "1 review snapshot (Campaign Optimization Review — <date>, blended ROAS: <X>)"
   - "1 campaign decision registry (<N> decisions, supersedes prior: <yes/no>)"
   - "1 optimization action plan (<N> urgent + <M> medium-term, supersedes prior: <yes/no>)"
   - Then ask: _"Save the above to Memory? Reply yes to save, no to skip, or tell me what to change."_

3. **On yes** — call `10xmemory` with `mode:"add"` for each entry. Report back what was saved.
4. **On no or changes** — hold off. If the user asks for changes, revise and re-show.

## Output

Use `Templates/campaign-optimization-report.md`. Always include confidence, missing data, next review date.

## Boundaries

- Recommendations only. Budget/bid changes live in the ad platform — flag them as operator actions.
- Any Shopify product/discount change is routed through `shopify-update-dry-run`.
- Memory reads are automatic — no confirmation needed. Memory writes are gated on explicit user approval. Never call `10xmemory` with `mode:"add"` until the user confirms the summary.
