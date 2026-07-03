---
name: shopify.admin_rest
whenToUse: When you need a quick read from a Shopify Admin REST endpoint on the user's ACTIVE store (e.g. products.json, orders.json, shop.json, customers.json) without writing a GraphQL query.
binding: script
target: app#adminRest
inputs: [path:string:required, credentialId:string:optional]
returns: json
---
GET a Shopify Admin API REST resource from the active store.

1. The store domain + Shopify app Client ID/Secret come from the active saved credential, or from `credentialId` when the caller needs a read against a specific saved account. Credentials are injected by the host as `__credentials` — never from you. The backend mints/refreshes the Admin access token.
2. Pass a relative REST `path` such as `products.json?limit=10`, `orders.json?status=any&limit=50`, or `shop.json`. Returns `{ ok, data }`, or `{ ok:false, error:"not_connected" }` when no store is connected.
3. Read-only convenience — for writes/mutations use `shopify.admin_graphql`.
