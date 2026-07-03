---
name: shopify.compose_dashboard
whenToUse: When the user asks to build, refresh, or redesign the Shopify store dashboard/canvas (e.g. "show me my store performance" or "build a Shopify dashboard").
binding: compose
target: shopify-dashboard
inputs: [intent:string:required]
returns: json
---

Compose the Shopify canvas from the global component pool.

1. Make sure the snapshot is fresh: run `shopify-sync` or `shopify.sync` if it looks stale, then call `shopify.compose_resolve` to get the resolved block spec.
2. Compose using the component IDs declared in the manifest: KPI stats, trend chart, action matrix, recommendation queue, product/customer/campaign tables.
3. Isolated: this writes only the Shopify canvas. It never modifies another plugin's canvas.
