---
name: meta_ads.spend_trend
whenToUse: When the user wants the spend/results trend over time, or to draw the dashboard's daily chart.
binding: script
target: app#spendTrend
inputs: [rangeDays:number, accountID:string, since:string, until:string]
returns: json
---
Daily time series for the window → `{ points: [{ date, spend, impressions, clicks, conversions, roas }] }` (one point per day, time_increment=1).
