---
name: marketing.list_campaigns
whenToUse: When the user wants to review which email campaigns are scheduled on the marketing calendar — e.g. "what campaigns are on the calendar?". Surfaces the local kind:"campaign" entries; join each row's campaignId to the email plugin for live state.
binding: script
target: list-campaigns.ts
inputs: []
returns: json
---
List the email campaigns scheduled on the marketing calendar (local, portable; calendar-side index).

1. Runs `scripts/list-campaigns.ts` — reads `output/marketing-calendar/state/entries.json` and returns only `kind:"campaign"` rows (reuses the existing entries-store; read-only).
2. Returns `{ ok, count, campaigns:[{ id, title, startDate, endDate, status, channel, campaignId, goalType }] }`.
3. This is the TIMING index. For live campaign state, join each row's `campaignId` back to the EMAIL plugin (`email.list_campaigns` / `GET /v2/handles/:handle/campaigns` / `email.campaign_health`).
