---
name: dashboard.compose_dashboard
whenToUse: When the user asks to build, design, redesign, or update a publishable Canvas dashboard, report, page, or simple site in OA-01 Dashboard.
binding: compose
target: dashboard-playground
inputs: [intent:string:required]
returns: json
---
Capability metadata for composing the Dashboard Canvas.

1. Canvas is for publishable artifacts/sites: KPIs, charts, tables, reports, Markdown notes, and full HTML pages.
2. Prefer a complete self-contained HTML document for visual dashboards and pages.
3. For quick structured summaries, declarative blocks are acceptable.
4. Keep Apps separate. Do not use this capability to publish or manage `output/dashboard/apps/<app-slug>/` local utilities.
5. Keep internal tool names out of user-facing prose. Tell the user the Dashboard or Canvas was updated.
6. Isolated: this writes only the Dashboard Canvas; it never modifies another plugin's canvas.
