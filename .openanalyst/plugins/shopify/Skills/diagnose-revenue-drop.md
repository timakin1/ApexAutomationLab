---
id: diagnose-revenue-drop
name: Diagnose Revenue Drop
whenToUse: When the user reports a revenue, order, AOV, or conversion-proxy drop and wants the root-cause breakdown — "why is revenue down", "what caused the AOV drop", "investigate the conversion drop last week".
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

Investigate a revenue, order, conversion-proxy, or AOV drop. Compare the requested period against a baseline and decompose the movement into actionable drivers.

## Steps

### Memory Preload

Before the diagnosis, pull prior context automatically (reads — no confirmation needed):

1. **Prior diagnostics** — `10xmemory` with `mode:"search"`, query for "revenue drop" or "diagnostic report" to find prior root-cause analyses. Note any recurring drivers, unresolved issues, or patterns (e.g. "product X drives drops 3 months in a row").
2. **Baseline snapshots** — `10xmemory` with `mode:"search"`, query for "revenue baseline" or "KPI snapshot" to pull the last healthy-period comparison point. Use this as the comparison anchor if the user hasn't specified a baseline.
3. **Open action items** — `10xmemory` with `mode:"search"`, query for "action plan" to surface any outstanding recommendations from prior diagnostics that may be unexecuted contributors.

1. **Readiness & snapshot** — `shopify.connection_status` → if disconnected, `connect-shopify`. Then `shopify.summary` + `shopify.data_version`; if stale, run the companion `shopify-sync` skill once. Use `shopify.dashboard` or targeted Admin GraphQL queries for the specific suspect/comparison windows.
2. **Pick baselines** — clarify the suspect period and the comparison baseline (prior period of equal length OR same period prior year). State both windows explicitly.
3. **Decomposition** — break the movement into these signals using `shopify.admin_graphql` for slice-by-slice queries:
   - Campaign / spend → `shopify.campaign_imports` + Shopify order `customerJourneySummary.utm*` fields
   - Product mix → `shopify.list_products` + per-product revenue from Admin GraphQL
   - Discounting → `discountApplications` on orders
   - AOV / units per order → orders aggregate
   - Inventory & draft risk → `shopify.action_matrix`
   - Region / customer segment → orders grouped by `shippingAddress.countryCode`, `customer.numberOfOrders`
   - Fulfillment / status → orders `displayFulfillmentStatus`, `cancelReason`, refunds
4. **Hypothesis ranking** — for each driver, state evidence + confidence + likely effect on the headline metric.
5. **Output** — produce `Templates/revenue-diagnostic-report.md`: Question → Period & Baseline → Data Sources → What Changed → Driver Breakdown table → Product/Campaign/Region/Inventory findings → Recommendations → Missing Data → Shopify Update Candidates (all dry-run first).

### Memory Write-Back

After the diagnosis is complete, prepare the memory saves. Do NOT call any memory write tools yet — show the user a confirmation summary first.

1. **Compile the payload.** Distill the diagnostic into durable memory entries:
   - **Diagnostic snapshot** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Revenue Drop Diagnostic — Jun 2026 (vs May 2026)"`. Content: suspect period, baseline, headline delta, top 3 root causes with confidence, bottom-line recommendation. Metadata: `{ source:"diagnose-revenue-drop", suspectPeriod, baselinePeriod, confidence }`.
   - **Root cause registry** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Root Cause Registry — Jun 2026"`. Content: each root cause with evidence strength, recurrence flag (from preload), and whether it's resolved. Supersede prior registry if found.
   - **Action plan** — `10xmemory` with `mode:"add"`, `scope:"project"`, title like `"Action Plan — Jun 12 2026"`. Content: recommended actions with owner, expected recovery timeline, verification metric. Supersede prior action plan if found.

2. **Show confirmation summary.** Display before any memory write:
   - "1 diagnostic snapshot (Revenue Drop Diagnostic — <period>, delta: <X%>)"
   - "1 root cause registry (<N> causes, supersedes prior: <yes/no>)"
   - "1 action plan (Action Plan — <date>, supersedes prior: <yes/no>)"
   - Then ask: _"Save the above to Memory? Reply yes to save, no to skip, or tell me what to change."_

3. **On yes** — call `10xmemory` with `mode:"add"` for each entry. Report back what was saved.
4. **On no or changes** — hold off. If the user asks for changes, revise and re-show.

## Boundaries

- Read-only. Any merchandising fix is routed to `shopify-merchandising-agent` + `shopify-update-dry-run`; any campaign change is routed to `shopify-optimization-operations-agent`.
- Separate facts from hypotheses explicitly.
- Memory reads are automatic — no confirmation needed. Memory writes are gated on explicit user approval. Never call `10xmemory` with `mode:"add"` until the user confirms the summary.
