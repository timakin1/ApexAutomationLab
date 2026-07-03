---
name: shopify.sync
whenToUse: When the user connects their Shopify store, clicks Refresh, or asks to sync/refresh Shopify data. Pulls LIVE shop, products, orders, and customers from the Shopify Admin API using backend-minted credentials, then rebuilds the dashboard snapshot (revenue / orders / AOV / products / customers / low-stock).
binding: script
target: app#syncShopify
inputs: [focus:string]
returns: json
---

Live-sync the configured Shopify store credential. The store's Shopify app Client ID/Secret are supplied by
the engine from the per-account connection (Account tab → Connect), never by you. Backend tools mint/refresh the short-lived Admin access token.
If the store is not connected it returns `{ ok:false, error:"not_connected" }` with
the steps to connect. On success the Account KPIs and dashboard reflect real data.

The sync pages through Shopify Admin GraphQL for products, orders, and customers instead of reading only the
first REST page. Sync always refreshes the broad local cache; period, region, and fulfillment filters are applied
later by `shopify.dashboard` and the native UI. For complete order history, the connected Shopify app must include
`read_all_orders` in addition to `read_orders`. If the shop domain, credentials, or approved Admin API scopes are
wrong, fail clearly and ask the user to reconnect the store; do not show demo data as if it were live Shopify data.
