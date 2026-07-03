---
name: shopify.search_products
whenToUse: When the Products app search box or an agent needs to find products across the full configured Shopify catalog, not only the cached snapshot or first page.
binding: script
target: app#searchProducts
inputs: [query:string:required, first:number, credentialId:string:optional]
returns: json
---

Search the active store's full Shopify product catalog. Use this for the Products tab and for AI product lookup;
do not use capped REST product-list calls for catalog browsing.

1. Uses the active saved Shopify credential injected by the host as `__credentials`.
2. The backend mints or reuses the short-lived Admin access token and pages through Shopify products server-side.
3. Filters across title, vendor, status, product type, handle, tags, and variant SKU.
4. Returns `{ ok, products, searchedPages, complete, limit }`. Raw tokens are never returned.
5. If `complete` is false, say the runtime page budget was reached and offer to narrow the query.
