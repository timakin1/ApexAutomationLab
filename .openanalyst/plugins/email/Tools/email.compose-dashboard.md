---
name: email.compose_dashboard
whenToUse: When the user asks to build, refresh, or redesign the email canvas/dashboard (e.g. "show me a campaign health dashboard" or "build an email overview").
binding: compose
target: email-campaign-dashboard
inputs: [intent:string:required]
returns: json
---
Compose the 10x Email canvas from the global component pool.

1. Gather context first: email.summary (from email.list_campaigns), the campaign rows, and — for a selected campaign — its health/rules/delivery.
2. Compose using the component IDs declared in the manifest — KPI stats for Active / Needs attention / Email-ready / Rules enabled, a status chip per campaign readiness, and result cards for campaigns ordered by status.
3. ISOLATED: this writes ONLY the 10x Email canvas. It never modifies another plugin's canvas.
