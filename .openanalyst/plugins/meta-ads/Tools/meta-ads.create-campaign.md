---
name: meta_ads.create_campaign
whenToUse: When the user (in the UI or chat) wants to create a new Meta ad campaign on the active account.
binding: script
target: app#createCampaign
inputs: [name:string:required, objective:string, status:string, dailyBudget:number, lifetimeBudget:number, bidStrategy:string]
returns: json
---
Create a campaign on the active ad account.

- `objective` accepts an outcome objective (OUTCOME_SALES, OUTCOME_LEADS, OUTCOME_ENGAGEMENT, OUTCOME_AWARENESS, OUTCOME_TRAFFIC, OUTCOME_APP_PROMOTION) or a friendly alias (sales, leads, traffic, awareness…). Defaults to OUTCOME_TRAFFIC.
- `status` defaults to PAUSED so nothing spends until the user activates it.
- `dailyBudget` / `lifetimeBudget` are in account-currency UNITS (e.g. 50 = 50.00/day); pass at most one. Campaign-level budget is optional — budgets are often set per ad set.
- Returns `{ ok, id, objective, status }`.
