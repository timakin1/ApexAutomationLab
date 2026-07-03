# Capabilities - OA-Shopify

What this plugin can do, what it plugs into, and the rules of engagement for every workflow.

## Provides

- **Account & connection** - Shopify stores are connected with provider-specific Shopify app credentials. Safe metadata (shop name, domain, currency) is persisted to `output/shopify/state/shopify.json`; secrets and generated Admin access tokens stay backend-only.
- **Snapshot brain** - `Scripts/app.ts` derives revenue, orders, AOV, trend, product rows, customer rows, inventory rows, campaign rows, action matrix, and recommendations from fetched Shopify provider data.
- **20 thin tools** - `shopify.connection_status`, `shopify.set_connection_meta`, `shopify.summary`, `shopify.ingest_snapshot`, `shopify.list_products`, `shopify.search_products`, `shopify.get_product`, `shopify.action_matrix`, `shopify.list_questions`, `shopify.list_events`, `shopify.campaign_imports`, `shopify.set_focus`, `shopify.data_version`, `shopify.dashboard`, `shopify.sync`, `shopify.admin_graphql`, `shopify.admin_rest`, `shopify.admin_request`, `shopify.compose_resolve`, `shopify.compose_dashboard`.
- **Account view, products view, and isolated Canvas** - file-defined under `Views/` and `Features/routes.json`.

## Plugs Into

- **Shopify Admin API** - the only Shopify I/O path. Provider reads and confirmation-gated writes run through the plugin's Admin API tools against the active saved Shopify credential.
- **`output/shopify/state/shopify.json`** - project-output cache for safe store metadata, normalized snapshot data, dashboard focus, and event history so UI and AI reuse the same data.
- **`data/imports/`** - campaign-spend exports, ad-platform diagnostics, ESP/CRM exports, and tracking proofs the user drops in. Surfaced through `shopify.campaign_imports`.
- **Plugin canvas** - `shopify.compose_dashboard` writes only this plugin's own canvas.

## Operating Model

### Readiness

1. `shopify.connection_status` gates everything. If `connected:false`, route the user to the Account tab and stop.
2. If connected, backend tools mint or refresh a short-lived Admin API access token from the saved Shopify Client ID and Client Secret.
3. Collect date range, objective, and available campaign files before analysis.

### Read Tools

- Cached: `shopify.summary`, `shopify.list_products`, `shopify.get_product`, `shopify.action_matrix`, `shopify.list_questions`, `shopify.list_events`, `shopify.campaign_imports`, `shopify.data_version`.
- Live: `shopify.sync`, `shopify.dashboard`, `shopify.admin_graphql`, `shopify.admin_rest`, `shopify.admin_request` with `method:"GET"`, and `shopify.search_products`.

### Write Tools

Every mutation follows the safe-write protocol:

1. **Recommendation** - restate the business reason in one sentence.
2. **Exact payload** - produce JSON for `shopify.admin_graphql` or `shopify.admin_request`.
3. **Risk review** - product visibility, SEO, inventory, discounting, customer impact, data integrity, rollback path.
4. **Dry run** - use `dryRun:true` on `shopify.admin_graphql` or `shopify.admin_request` where available.
5. **User approval gate** - stop until the user approves the exact payload.
6. **Confirmed write** - call the same Shopify Admin API tool with `confirmed:true`.
7. **Record outcome** - what changed, where saved, and the verification metric.

### Analysis Sequence

1. Confirm connection and date range.
2. Pull Shopify data with plugin tools.
3. Read relevant imports from `data/imports`.
4. Build a metric spine: revenue, orders, AOV, units, refunds/status, discounting, product mix, inventory, customer mix, region, campaign spend.
5. Compare current period vs prior period or target.
6. Separate facts from hypotheses.
7. Recommend actions with expected impact, risk, effort, owner, and verification metric.

## Never

- Replace Shopify store credentials with a Product Suite handle.
- Modify another plugin's folder, canvas, dashboard, credentials, or DB.
- Read or expose client secrets or generated access tokens.
- Claim live validation of GA4, GTM, Meta Pixel, Klaviyo, HubSpot, or ad-platform APIs from this project without imported diagnostics under `data/imports`.
- Call `confirmed:true` on a Shopify mutation without explicit user approval of the exact payload.
