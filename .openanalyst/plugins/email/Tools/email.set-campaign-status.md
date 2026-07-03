---
name: email.set_campaign_status
whenToUse: Write — change a campaign's lifecycle status (launch=ACTIVE, pause=PAUSED, resume=ACTIVE, complete=COMPLETED). ONLY call after email.gate_campaign_status returns ok:true; pass that gate's body fields.
binding: http
target: POST /v2/handles/:handle/campaigns
inputs: [handle:string:required, campaignId:string:required, status:string:required, goalType:string]
returns: json
---
Set a campaign's lifecycle status on the project-bound Product Suite handle (live 10x write - external_write risk).

`POST /v2/handles/:handle/campaigns` is an UPSERT keyed by `campaignId`: re-posting an existing campaign with a new `status` transitions its lifecycle. There is intentionally no separate update route — this mirrors the campaign form on the platform.

1. GATED: run `email.gate_campaign_status` first. Only when it returns `ok:true` call this with the gate body; do not supply a handle override.
2. Launching a campaign (`status: "ACTIVE"`) starts its enabled email-rules firing on their triggers; `PAUSED` halts firing; `COMPLETED` closes it. There is still no manual send — sending is performed by the rule engine while ACTIVE.
3. `:handle` auto-fills from the project-bound Product Suite context; `campaignId`/`status`/`goalType` go in the JSON body. JWT attached automatically.
4. Returns `{ ok, status, data }`.
