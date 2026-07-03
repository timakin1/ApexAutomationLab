---
name: meta_ads.compose_dashboard
whenToUse: When the user asks to build, refresh, or redesign the Meta Ads dashboard/canvas (e.g. "show ad performance" or "build a Meta Ads dashboard").
binding: compose
target: meta-ads-dashboard
inputs: [intent:string:required]
returns: json
---
Compose the Meta Ads canvas from the global component pool.

1. Gather context: account summary (meta_ads.summary) and campaigns (meta_ads.list_campaigns).
2. Compose using the component IDs declared in the manifest — KPI stats for spend/ROAS/CPA, a status chip per campaign, result cards for the top spenders.
3. ISOLATED: this writes ONLY the Meta Ads canvas. It never modifies another plugin's canvas.
