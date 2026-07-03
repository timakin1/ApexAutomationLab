---
name: meta_ads.update_campaign
whenToUse: When the user edits a campaign's name, objective, budget, bid strategy, or status (rename, change budget, etc.).
binding: script
target: app#updateCampaign
inputs: [id:string:required, name:string, status:string, objective:string, dailyBudget:number, lifetimeBudget:number, bidStrategy:string]
returns: json
---
Update one campaign. Only the fields you pass are changed (partial update).

- `dailyBudget` / `lifetimeBudget` are in account-currency UNITS (e.g. 75 = 75.00/day).
- `status` = ACTIVE | PAUSED.
- Returns `{ ok, id, updated:[fields] }`. Use meta_ads.set_campaign_status for a simple pause/resume.
