---
name: email.open_campaign
whenToUse: When the user opens/selects a campaign row to expand its detail (health, rules, delivery), or asks to collapse it again. This is the only stateful local action.
binding: script
target: app#openCampaign
inputs: [campaignId:string:required]
returns: json
---
Toggle the selected campaign (local, portable) — ports the origin `email.action` command `campaign.open`.

1. Runs `scripts/app.ts` export `openCampaign` with `{ campaignId }`. Re-selecting the same id CLEARS it (toggle).
2. Persists `selectedCampaignId` to `output/email/state/ui.json`.
3. Returns `{ ok:true, selectedCampaignId }`. After selecting, run the lazy per-campaign reads (email.campaign_health / email.campaign_funnel / email.list_rules / email.list_messages / email.list_events) and feed them into the compose handlers.
