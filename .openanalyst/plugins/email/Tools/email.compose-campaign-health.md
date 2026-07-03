---
name: email.compose_campaign_health
whenToUse: When rendering the Campaign Health detail block for the selected campaign — merge its health + funnel reads.
binding: script
target: app#composeCampaignHealth
inputs: [healthData:json, funnelData:json, campaignId:string]
returns: json
---
Merge GET /campaigns/:id/health + GET /analytics?funnel=true&campaignId=:id into the Campaign Health detail (ports the health/funnel merge).

1. Call `email.campaign_health` and `email.campaign_funnel` (http) for the selected campaign; pass their results as `healthData` / `funnelData` and the `campaignId`.
2. Runs `scripts/app.ts` export `composeCampaignHealth`.
3. Returns `{ health, clicks, conversions }`.
