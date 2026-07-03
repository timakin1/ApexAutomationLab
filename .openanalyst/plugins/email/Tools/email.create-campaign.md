---
name: email.create_campaign
whenToUse: Write — create a campaign record. ONLY call after email.gate_campaign_create returns ok:true; pass that gate's body fields.
binding: http
target: POST /v2/handles/:handle/campaigns
inputs: [handle:string:required, campaignId:string:required, goalType:string, status:string, trackingPreset:string, conversionEventType:string, primarySlug:string, primaryLink:string]
returns: json
---
Create a campaign on the project-bound Product Suite handle (live 10x write - external_write risk).

1. GATED: run `email.gate_campaign_create` first. Only when it returns `ok:true` call this with the gate body; do not supply a handle override.
2. `:handle` auto-fills from the project-bound Product Suite context; the remaining fields go in the JSON body. JWT attached automatically.
3. Returns `{ ok, status, data }`.
