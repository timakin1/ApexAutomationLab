---
name: meta_ads.list_campaigns
whenToUse: When the user opens the Campaigns view or asks which campaigns are running. Lists every campaign with status, spend, and ROAS.
binding: script
target: app#listCampaigns
inputs: [rangeDays:number, status:string, accountID:string, since:string, until:string]
returns: json
---
List the campaigns on the configured Meta ad account.

1. Call the route; it returns `{ campaigns: [{ id, name, status, objective, spend, impressions, clicks, ctr, roas, updatedAt }] }`.
2. The Campaigns feature uses this as its `listTool` (a table of campaigns).
3. The Account view derives the active-campaign count from it (see views/account.json).
