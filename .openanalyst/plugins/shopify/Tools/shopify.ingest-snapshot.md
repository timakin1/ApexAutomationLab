---
name: shopify.ingest_snapshot
whenToUse: After fetching Shopify provider data through shopify.sync or Admin API tools. Pass raw orders, products, customers, and inventory rows here to compute and persist the dashboard snapshot.
binding: script
target: app#ingestSnapshot
inputs: [orders:array, products:array, customers:array, inventory:array, rangeDays:number, focus:string, question:string, questionId:string]
returns: json
---

Compute the dashboard snapshot from raw Shopify rows.

1. Runs `Scripts/app.ts` export `ingestSnapshot`.
2. Derives revenue, AOV, order count, product/customer/inventory counts,
   low-stock count, trend buckets, product/customer/inventory projections,
   campaign rows from `data/imports`, and recommendations.
3. Writes the normalized snapshot, focus, range, and last question to
   `output/shopify/state/shopify.json` so the app UI and AI workflows share the same
   project-output cache.
