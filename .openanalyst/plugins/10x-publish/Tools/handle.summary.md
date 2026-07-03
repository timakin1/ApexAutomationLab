---
name: handle.summary
whenToUse: When the account view opens or the user asks for an overview of publishing activity (page counts, live pages, recent visits).
binding: http
target: GET /v2/workspace/publishing-summary
inputs: []
returns: json
---
Fetch the workspace publishing summary.

1. Call the route; it returns aggregate stats `{ handles, pages, livePages, visits }`.
2. Render these as KPI stats at the top of the account view.
