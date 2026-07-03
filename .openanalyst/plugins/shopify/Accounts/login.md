---
auth: token
provider: Shopify
fields: [shopDomain, clientId, clientSecret]
---

Connect your Shopify store with a Shopify app Client ID and Client Secret. OpenAnalyst will mint short-lived Admin API access tokens on the backend and refresh them when they expire.

1. In the Shopify Dev Dashboard, open your app and copy the **Client ID** and **Client Secret**.
2. Confirm the app is installed on the target store.
3. Configure and approve the Admin API scopes needed for this dashboard: `read_products`, `read_orders`, `read_all_orders`, `read_customers`, `read_inventory`.

Fields:
- **shopDomain** — your store's `*.myshopify.com` domain (Settings → Domains), e.g. `acme.myshopify.com`.
- **clientId** — the Shopify app Client ID.
- **clientSecret** — the Shopify app Client Secret. This is stored locally and used only by backend tools to request Admin API access tokens.

Credentials are stored locally, per account, and are never committed. Generated Admin access tokens stay backend-only, are cached in memory until near expiry, and are refreshed with the same client credentials grant.
