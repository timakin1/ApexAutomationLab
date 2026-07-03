---
name: shopify.get_product
whenToUse: When the user opens a single product's detail page from the Products view.
binding: script
target: app#getProduct
inputs: [id:string:required]
returns: json
---
Fetch one product's detail from the last snapshot.

1. Runs `scripts/app.ts` export `getProduct` with `{ id }` — returns `{ ok, product }` from `snapshot.productRows`.
2. The Products feature calls this as its `detailTool` to fill the detail page.
3. If the id is not in the last snapshot, returns `{ ok:false }` prompting a Shopify sync. For richer live detail, use `shopify.search_products`, `shopify.admin_graphql`, or `shopify.admin_request`.
