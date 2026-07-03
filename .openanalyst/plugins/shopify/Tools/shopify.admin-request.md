---
name: shopify.admin_request
whenToUse: When a Shopify Admin REST call needs the active store's backend-minted Admin access token, including endpoints beyond the read-only shopify.admin_rest helper.
binding: script
target: app#adminRequest
inputs: [method:string:required, path:string:required, params:string, body:string, confirmed:boolean, dryRun:boolean, credentialId:string:optional]
returns: json
---

Run a Shopify Admin REST request through the backend token resolver.

1. Uses the active saved Shopify credential injected by the host as `__credentials`.
2. The backend mints or reuses the short-lived Admin access token and sends it server-side.
3. Pass `path` as a relative Admin REST path, for example `products.json`, `products/123.json`, or `orders.json`.
4. Pass optional `params` and `body` as JSON object strings.
5. GET requests run directly. POST, PUT, PATCH, and DELETE require `confirmed:true`, unless `dryRun:true` is set.
6. The raw Admin access token is never returned; secret-shaped response fields are redacted.
