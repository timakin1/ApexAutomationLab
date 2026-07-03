---
name: shopify.summary
whenToUse: When the user opens the Shopify account view or asks how the store is doing. Returns the connected store's headline KPIs.
binding: script
target: app#summary
inputs: []
returns: json
---

Summarize the configured Shopify store from the last persisted snapshot.

1. Runs `Scripts/app.ts` export `summary`; returns safe KPI data from `output/shopify/state/shopify.json`.
2. The Account view binds these to the Overview KPIs.
3. Money fields are in the store's currency. Refresh the snapshot through `shopify-sync` or `shopify.sync`; never invent numbers when nothing is connected.
