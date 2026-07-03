---
id: shopify-sync
name: Sync & analyze the Shopify store
whenToUse: When the user asks to connect their Shopify store, sync it, refresh the dashboard, see store performance, or run any Shopify read/write - "connect Shopify", "how is my store doing", "refresh my Shopify dashboard", "create a product", "list my orders this month", "add a discount code". On-demand only; never poll or sync in the background.
componentIds: [display.heading, display.kpi-stat, display.status-chip, composite.result-card, display.empty-state]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Drive the Shopify plugin end to end. Shopify is reached through this plugin's
own `shopify.*` tools against the active saved Shopify store credential. The
local brain in `Scripts/app.ts` normalizes fetched provider data into
`output/shopify/state/shopify.json` so the UI, dashboard, and AI share the same cache.

The active credential row stores the user's Shopify app Client ID and Client
Secret locally. Backend tools mint and refresh short-lived Admin access tokens
with Shopify's client credentials grant. Never return the client secret or
generated access token in page payloads.

Local plugin tools: `shopify.connection_status`, `shopify.set_connection_meta`,
`shopify.summary`, `shopify.ingest_snapshot`, `shopify.set_focus`,
`shopify.list_questions`, `shopify.list_events`, `shopify.campaign_imports`,
`shopify.action_matrix`, `shopify.list_products`, `shopify.search_products`,
`shopify.get_product`, `shopify.admin_graphql`, `shopify.admin_rest`,
`shopify.admin_request`, `shopify.dashboard`, `shopify.sync`,
`shopify.compose_resolve`, and `shopify.compose_dashboard`.

STEP 1 - CONNECTION CHECK. Call `shopify.connection_status`.

- If `connected:false`, stop and tell the user to open the Shopify Account tab
  and connect the target `.myshopify.com` domain with the app Client ID and
  Client Secret.
- If `connected:true`, proceed. The backend will mint or refresh the Admin API
  token as needed.

STEP 2 - RECORD SAFE METADATA.

1. Call `shopify.admin_rest { path:"shop.json" }`.
2. Read `shop.name`, `shop.currency`, and `shop.myshopify_domain` or equivalent.
3. Call `shopify.set_connection_meta { shopName, shopDomain, currency }`. No
   secrets are stored in the snapshot file.

STEP 3 - SYNC PROVIDER DATA INTO THE LOCAL SNAPSHOT.

1. Prefer `shopify.sync { focus? }` for the standard refresh. It fetches the
   connected shop, products, orders, and customers through the real Shopify Admin
   API, then writes the normalized broad cache. Period, region, and fulfillment
   filters belong to `shopify.dashboard` and the UI, not to sync.
2. For custom reads, use `shopify.admin_graphql`, `shopify.admin_rest`,
   `shopify.admin_request` with `method:"GET"`, or `shopify.search_products`.
   Feed raw provider rows into `shopify.ingest_snapshot { orders, products,
   customers, inventory, focus?, questionId? }` when you need to
   recompute the dashboard cache yourself.
3. Report what synced: orders, revenue, products, low-stock items, and any
   connection issue.

STEP 4 - COMPOSE OR ANALYZE.

- To build the canvas, call `shopify.compose_resolve { intent }`, then
  `shopify.compose_dashboard { intent }`.
- To change focus or range without refetching, call `shopify.set_focus`.
- Answer "what should I do?" with `shopify.action_matrix`; answer "what can you
  analyze?" with `shopify.list_questions`; use `shopify.campaign_imports` for
  ROAS or spend evidence from imported files.

WRITES ARE CONFIRMATION-GATED.

For every mutation, show the exact Shopify Admin API request, get explicit user
approval, then call `shopify.admin_graphql` or `shopify.admin_request` with
`confirmed:true`. Use `dryRun:true` first where the tool supports it. Reads never
need confirmation.

RULES:

- On-demand only - never schedule, poll, or re-sync without a fresh user request.
- Confirm before every write and pass `confirmed:true` only after approval.
- The local brain is pure derivation - provider data is fetched by Shopify Admin
  API tools, then cached through `shopify.ingest_snapshot` or `shopify.sync`.
- For complete order history, the connected Shopify app must have
  `read_all_orders` approved in addition to `read_orders`. Without it, Shopify
  may only return recent orders even though pagination is working.
- Product Suite handles are not Shopify accounts and must not be offered as a
  way to select, connect, or replace a Shopify store.
