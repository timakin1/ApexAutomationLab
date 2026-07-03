---
name: email.compose_campaign_rows
whenToUse: When rendering the Campaigns table — normalize the live campaigns list into table rows. Feeds the Campaigns native feature + the account view table.
binding: script
target: app#composeCampaignRows
inputs: [campaignsData:json]
returns: json
---
Normalize GET /campaigns into table rows (ports campaignRows()).

1. Pass the `email.list_campaigns` http result as `campaignsData`.
2. Runs `scripts/app.ts` export `composeCampaignRows`; tolerates campaigns/items/data envelopes and emailRuleCount/enabledRuleCount aliases.
3. Returns `{ rows: [{ campaignId, status, goalType, readiness, enabledRules, updatedAt }] }`.
