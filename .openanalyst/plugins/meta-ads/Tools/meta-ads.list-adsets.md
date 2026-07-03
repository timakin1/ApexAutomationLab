---
name: meta_ads.list_adsets
whenToUse: When the user asks about ad sets / targeting groups, or drills into a campaign's ad sets. Lists ad sets with status, optimization goal, budget, and performance.
binding: script
target: app#listAdSets
inputs: [rangeDays:number, campaignId:string, status:string, accountID:string, since:string, until:string]
returns: json
---
List ad sets on the configured Meta ad account (or within `campaignId`), joined with ad-set-level insights → `{ adsets: [{ id, name, status, optimizationGoal, billingEvent, dailyBudget, campaignId, spend, impressions, clicks, ctr, cpc, conversions, roas, costPerConversion, updatedAt }] }`.
