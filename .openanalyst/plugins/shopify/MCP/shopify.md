---
id: shopify-admin-api
name: Shopify Admin API
url: ""
transport: local
auth: plugin-credentials
---

DOCUMENTATION ONLY - the AI uses this plugin's file-defined tools, not a generic
integration server.

The primary endpoint surface is token-backed and provider-specific:

- `shopify.admin_graphql { query, variables, confirmed?, dryRun? }` - Admin API GraphQL reads and confirmation-gated mutations.
- `shopify.admin_rest { path }` - GET an Admin API REST resource such as `products.json` or `orders.json`.
- `shopify.admin_request { method, path, params?, body?, confirmed?, dryRun? }` - token-backed REST calls beyond GET, confirmation-gated for writes.
- `shopify.search_products { query, first? }` - paginated live catalog search beyond the cached snapshot.
- `shopify.dashboard { ...filters }` and `shopify.sync` - live dashboard snapshot and refresh.

These tools use the active Shopify store credential saved from the Account tab.
The backend mints or refreshes Admin API access tokens and never returns the
Client Secret or generated access token to the model or UI.

Fetched provider data is normalized into `output/shopify/state/shopify.json` so the UI, AI, and
dashboard read the same project-output cache. Product Suite handles are not used
for Shopify account selection.
