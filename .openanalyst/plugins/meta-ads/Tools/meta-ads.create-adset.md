---
name: meta_ads.create_adset
whenToUse: When the user creates a new ad set under a campaign (audience + budget + optimization layer).
binding: script
target: app#createAdSet
inputs: [campaignId:string:required, name:string:required, dailyBudget:number, lifetimeBudget:number, optimizationGoal:string, billingEvent:string, bidAmount:number, countries:string, ageMin:number, ageMax:number, status:string]
returns: json
---
Create an ad set under `campaignId`.

- `countries` = ISO codes (e.g. ["US","CA"]); defaults to ["US"]. `ageMin`/`ageMax` default 18–65.
- `optimizationGoal` defaults LINK_CLICKS, `billingEvent` IMPRESSIONS (these need no pixel). OFFSITE_CONVERSIONS needs a pixel/promoted object (not yet wired).
- `dailyBudget` / `lifetimeBudget` in account-currency units; only valid when the campaign is NOT using campaign budget optimization.
- Starts PAUSED. Returns `{ ok, id, campaignId }`.
