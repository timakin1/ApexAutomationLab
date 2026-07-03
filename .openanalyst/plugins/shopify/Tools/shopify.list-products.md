---
name: shopify.list_products
whenToUse: When the user opens the Products view or asks what products the store sells. Lists products from the last snapshot with status, inventory, and recommendation.
binding: script
target: app#listProducts
inputs: []
returns: json
---
List the products in the configured Shopify store (from the last persisted snapshot — instant).

1. Runs `scripts/app.ts` export `listProducts` — returns `[{ id, title, handle, status, inventory, updatedAt, recommendation }]` projected from `snapshot.productRows`.
2. The Products feature uses this as its `listTool` (one card per product); the Account view derives the product count from it.
3. A live refresh comes from the sync skill or `shopify.sync`; this tool reads the cached projection so the view is instant.
