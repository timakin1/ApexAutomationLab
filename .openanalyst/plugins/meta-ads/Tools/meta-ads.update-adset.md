---
name: meta_ads.update_adset
whenToUse: When the user edits an ad set's name, status, budget, bid, or optimization goal.
binding: script
target: app#updateAdSet
inputs: [id:string:required, name:string, status:string, dailyBudget:number, lifetimeBudget:number, bidAmount:number, optimizationGoal:string]
returns: json
---
Partial update of one ad set (only fields passed change). Budgets/bid in account-currency units. `status` = ACTIVE | PAUSED. Returns `{ ok, id, updated:[fields] }`.
