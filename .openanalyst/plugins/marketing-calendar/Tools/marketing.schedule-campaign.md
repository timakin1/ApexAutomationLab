---
name: marketing.schedule_campaign
whenToUse: When the user wants to place an EMAIL campaign on the marketing calendar — e.g. "plan a Black Friday email campaign for Nov 24 and put it on the calendar". Bridges the email plugin (campaign internals) and this calendar (timing). Stores the email plugin's campaignId on the entry.
binding: script
target: schedule-campaign.ts
inputs: [startDate:string:required, title:string, endDate:string, status:string, channel:string, goalType:string, campaignId:string]
returns: json
---
Schedule an email campaign on the marketing calendar (local, portable; cross-functional with the email plugin).

1. Runs `scripts/schedule-campaign.ts` with `{ startDate (yyyy-mm-dd), title?, endDate?, status?, channel?, goalType?, campaignId? }` and persists a `kind:"campaign"` entry to `output/marketing-calendar/state/entries.json` (reuses the existing entries-store; does not rewrite it).
2. The email plugin owns the campaign itself (create/identify it there with `email.campaign_create`, capture the `campaignId`); this tool records the TIMING and stores `campaignId` so the two stay joined. Validates `endDate >= startDate`.
3. Returns `{ ok, entry, note }`. Refresh the Calendar to see it. Do NOT send email from here — sending stays in the email plugin.
