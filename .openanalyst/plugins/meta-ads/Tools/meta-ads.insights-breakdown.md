---
name: meta_ads.insights_breakdown
whenToUse: When the user asks where spend/results come from — by platform, placement, demographics, country, region, or device. Powers the dashboard breakdown panels.
binding: script
target: app#insightsBreakdown
inputs: [rangeDays:number, breakdown:string, accountID:string, since:string, until:string]
returns: json
---
Account insights broken down by a dimension. `breakdown` is one of: platform, placement, demographics, age, gender, country, region, device → `{ breakdown, dimension, rows: [{ label, spend, impressions, clicks, ctr, cpc, conversions, roas, costPerConversion }] }` (sorted by spend).
