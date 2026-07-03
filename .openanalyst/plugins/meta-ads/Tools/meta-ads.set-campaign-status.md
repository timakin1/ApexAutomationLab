---
name: meta_ads.set_campaign_status
whenToUse: When the user pauses or resumes a campaign (the Pause/Resume toggle, or "pause my X campaign").
binding: script
target: app#setCampaignStatus
inputs: [id:string:required, status:string, paused:boolean]
returns: json
---
Pause or resume a campaign. Pass `status` (ACTIVE | PAUSED) or `paused` (true = PAUSED, false = ACTIVE). Returns `{ ok, id, updated }`.
