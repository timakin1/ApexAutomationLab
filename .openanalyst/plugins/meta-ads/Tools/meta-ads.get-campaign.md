---
name: meta_ads.get_campaign
whenToUse: When the user opens a single campaign's detail page from the Campaigns view.
binding: script
target: app#getCampaign
inputs: [id:string:required, rangeDays:number]
returns: json
---
Fetch one campaign's detail.

1. Resolve `id` from the selected campaign row.
2. Call the route; it returns the campaign with its ad sets, ads, and the daily insight trend.
3. The Campaigns feature calls this as its `detailTool` to fill the detail page.
