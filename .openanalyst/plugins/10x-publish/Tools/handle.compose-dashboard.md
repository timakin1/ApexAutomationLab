---
name: handle.compose_dashboard
whenToUse: When the user asks to build, redesign, or update the 10X Handle dashboard/canvas (e.g. "build a dashboard for my handle" or "show publishing metrics").
binding: compose
target: 10x-publish-dashboard
inputs: [intent:string:required]
returns: json
---
Compose the 10X Handle Canvas from the global component pool.

1. Gather context: handle summary (handle.summary) and pages (handle.list_pages).
2. Compose using the component IDs declared in the manifest — KPI stats for page/visit counts, a status chip per page, result cards per handle.
3. ISOLATED: this writes ONLY the 10X Handle Canvas. It can never modify another plugin's Canvas. Cross-plugin dashboards happen only when the main chat calls that plugin's own compose tool.
