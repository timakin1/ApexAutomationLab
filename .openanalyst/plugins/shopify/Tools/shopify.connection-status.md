---
name: shopify.connection_status
whenToUse: When the account view needs the connection header, or you need to know if a store is connected before showing live KPIs. Returns safe connection metadata only.
binding: script
target: app#connectionStatus
inputs: []
returns: json
---
Return the safe Shopify connection metadata for the Account header + KPI gating.

1. Runs `scripts/app.ts` export `connectionStatus` — returns `{ connected, shopName, shopDomain, currency, authMode, lastSyncedAt }`.
2. NO token / secret / last4 is ever returned. `connected` is true only when the active credential row has either Shopify app client credentials or a legacy Admin API token.
3. The account view's connected/disconnected branch reads this.
