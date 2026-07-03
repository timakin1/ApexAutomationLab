---
name: email.campaign_health
whenToUse: Lazy expand read — only when a campaign is selected (email.open_campaign). Overall health + counts for the selected campaign.
binding: http
target: GET /v2/handles/:handle/campaigns/:campaignId/health
inputs: [handle:string:required, campaignId:string:required]
returns: json
---
Read the selected campaign's health (live 10x read; lazy — gated by the selection).

1. `:handle` auto-fills from the project-bound Product Suite context; pass `campaignId`. JWT attached automatically.
2. Returns `{ ok, status, data }` with `{ overallStatus, ... }`.
3. Feed `data` (with the funnel) into `email.compose_campaign_health`.
