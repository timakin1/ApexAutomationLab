---
name: shopify.compose_resolve
whenToUse: Right before composing the Shopify canvas — to get the fully-resolved block spec (KPI strip, trend chart, action matrix, recommendation queue, product/customer/campaign tables) mapped from the current snapshot onto the manifest's component IDs.
binding: script
target: app#composeDashboard
inputs: [intent:string:required]
returns: json
---
Resolve the Shopify dashboard composition from the snapshot (the local brain behind `shopify.compose_dashboard`).

1. Runs `scripts/app.ts` export `composeDashboard` with `{ intent }` — returns `{ ok, intent, view:"canvas", connected, focus, rangeDays, blocks:[...] }`.
2. `blocks` are pre-mapped: display.heading + display.kpi-stat strip (revenue/orders/AOV/low-stock/campaign-files/customers), a line chart from `snapshot.trend`, the action-matrix table, the recommendation list, product/customer/campaign tables.
3. When no snapshot exists yet it returns a heading + empty-state prompting a sync. Pure local — does not write the canvas; `shopify.compose_dashboard` (binding: compose) owns canvas isolation. Pass these blocks to the compose step.
