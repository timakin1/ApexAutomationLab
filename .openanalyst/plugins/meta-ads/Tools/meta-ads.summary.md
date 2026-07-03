---
name: meta_ads.summary
whenToUse: When the user opens the Meta Ads account view or asks how the ad account is performing. Returns the configured Meta ad account's headline metrics.
binding: script
target: app#summary
inputs: [rangeDays:number, accountID:string, since:string, until:string]
returns: json
---
Summarize the configured Meta ad account.

1. Call the route; it returns `{ accountName, currency, spend, impressions, clicks, ctr, cpc, conversions, roas, costPerConversion }` for the `rangeDays` window (default 30).
2. The Account view binds these to the Overview KPIs (Spend, ROAS, CPA — see views/account.json).
3. Money fields are in the account `currency`. Never invent numbers when the account is not connected — show the empty state instead.
