---
name: email.gate_campaign_create
whenToUse: ALWAYS run this before email.create_campaign. It is the confirmed-gate + payload builder for creating a campaign.
binding: script
target: app#gateCampaignCreate
inputs: [campaignId:string:required, goalType:string, status:string, trackingPreset:string, conversionEventType:string, primarySlug:string, primaryLink:string, confirmed:boolean]
returns: json
---
Confirmed-gate + body build for campaign create (ports requireConfirmed + the create payload).

1. Runs `scripts/app.ts` export `gateCampaignCreate`. Returns `{ ok:false, error:"confirmation_required" }` unless `confirmed===true`.
2. On ok, returns `{ ok:true, body:{ campaignId, goalType, status, trackingPreset?, conversionEventType?, primarySlug?, primaryLink? } }`.
3. ONLY when `ok:true`, call the http tool `email.create_campaign` with `{ handle, ...body }`. Never call the http write before this gate passes.
