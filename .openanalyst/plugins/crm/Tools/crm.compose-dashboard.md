---
name: crm.compose_dashboard
whenToUse: When the user asks to build, refresh, or redesign the CRM pipeline dashboard/canvas (e.g. "show my pipeline" or "build a CRM dashboard").
binding: compose
target: crm-dashboard
inputs: [intent:string:required]
returns: json
---
Compose the CRM canvas from the global component pool.

1. Gather context: workspace summary (crm.summary), opportunities (crm.list_opportunities), and contacts (crm.list_contacts).
2. Compose using the component IDs declared in the manifest — KPI stats for pipeline value / open deals / win rate, a status chip per stage, result cards for the top opportunities.
3. ISOLATED: this writes ONLY the CRM canvas. It never modifies another plugin's canvas.
