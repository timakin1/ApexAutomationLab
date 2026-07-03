---
name: shopify.set_connection_meta
whenToUse: After Shopify credentials have been saved and the shop domain/name/currency are known. Records SAFE store metadata into local state.
binding: script
target: app#setConnectionMeta
inputs: [shopName:string:required, shopDomain:string:required, currency:string]
returns: json
---
Persist SAFE Shopify connection metadata (display-only; never stores client secret or access token).

1. Runs `scripts/app.ts` export `setConnectionMeta` with `{ shopName, shopDomain, currency }`.
2. Writes `{ shopName, shopDomain (*.myshopify.com, display only), currency, connectedAt }` into `output/shopify/state/shopify.json`. NO client secret or Admin access token is written here.
3. Returns `{ ok, connection }`. The account view's connected branch + `shopify.connection_status` read this.
