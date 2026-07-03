---
name: shopify.list_events
whenToUse: When the canvas or account view needs the "Recent Dashboard Questions" history list.
binding: script
target: app#listEvents
inputs: []
returns: json
---
Return the recent dashboard-question history (port of Arjun's dashboardEvents() / shopify_dashboard_event).

1. Runs `scripts/app.ts` export `listEvents` — returns the last 8 events `[{ id, focus, rangeDays, question, createdAt }]` from `output/shopify/state/shopify.json`.
2. Feeds the "Recent Dashboard Questions" list so the user can re-open a prior analysis.
