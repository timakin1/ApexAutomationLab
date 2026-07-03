---
name: email.campaign_funnel
whenToUse: Lazy expand read — funnel analytics (clicks/conversions) for the selected campaign.
binding: http
target: GET /v2/handles/:handle/analytics?funnel=true&campaignId=:campaignId
inputs: [handle:string:required, campaignId:string:required]
returns: json
---
Read the selected campaign's funnel analytics (live 10x read; lazy).

1. `:handle` auto-fills from the project-bound Product Suite context; `:campaignId` fills the query param. JWT attached automatically.
2. Returns `{ ok, status, data }` with `{ funnel: [{ campaignId, clicks, conversions }] }`.
3. Feed `data` (with the health) into `email.compose_campaign_health`.
