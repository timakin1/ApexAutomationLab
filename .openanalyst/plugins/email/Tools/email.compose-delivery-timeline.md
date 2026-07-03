---
name: email.compose_delivery_timeline
whenToUse: When rendering the Delivery Timeline for the selected campaign — correlate recent messages with delivery events and attribute them to the campaign.
binding: script
target: app#composeDeliveryTimeline
inputs: [messagesData:json, eventsData:json, campaignId:string]
returns: json
---
Correlate GET /email/messages?limit=25 with GET /email/events?limit=100 and attribute to the campaign (ports campaignDeliveryItems()).

1. Call `email.list_messages` and `email.list_events` (http); pass their results as `messagesData` / `eventsData` and the `campaignId`.
2. Runs `scripts/app.ts` export `composeDeliveryTimeline`; attributes messages by `campaignId` or via event `messageId`s.
3. Returns `{ items: [{ id, title, status, timestamp, description }], empty }`. When `empty` is true, show the "campaign-attributed delivery unavailable" notice. NOTE: this is GET-only — there is no send.
