---
name: shopify.dashboard
whenToUse: When the Dashboard view loads/refreshes, or the user changes a dashboard filter (fulfillment status, billing region, period, or a custom date range), or asks for live store performance. Returns the full live dashboard snapshot for the ACTIVE connected store.
binding: script
target: app#dashboard
inputs: [fulfillmentStatus:string, billingRegion:string, period:string, rangeDays:number, startDate:string, endDate:string]
returns: json
---
Return the live Shopify dashboard snapshot for the active store credential.

1. Resolves the ACTIVE credential from the plugin vault (Account tab → Connect / select active), then calls Arun's snapshot engine (`scripts/shopify-data.ts` → `loadShopifyDashboardSnapshot`) against the Shopify Admin GraphQL API with the supplied filters.
2. Returns `{ ok, snapshot }` where `snapshot` is the `ShopifyDashboardSnapshot` the native Dashboard view renders — metrics (Gross Sales / Orders / AOV / Units Sold / Discounts), order trend, sync status, order health, revenue mix, item sales, geography, fulfillment, growth drivers, attention items, and the available billing-region filter options.
3. If no store is connected, `snapshot.connected` is false with a "connect a store" prompt — no token is required to call this.
