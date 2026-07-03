---
name: email.gate_campaign_status
whenToUse: Write gate — validate + build the body for a campaign lifecycle change (launch / pause / resume / complete). Run BEFORE email.set_campaign_status; only call the http write when this returns ok:true.
binding: script
target: app#gateCampaignStatus
inputs: [campaignId:string:required, status:string:required, goalType:string, confirmed:boolean]
returns: json
---
Validate and build the body for a campaign status change (confirmed-gated, local — no token).

1. Pass `{ campaignId, status, goalType?, confirmed:true }`. `status` must be one of `DRAFT`, `ACTIVE`, `PAUSED`, `COMPLETED` (case-insensitive). Launching a campaign = `ACTIVE`.
2. Returns `{ ok:true, body:{ campaignId, status, goalType? } }` on success, or `{ ok:false, error }` (`confirmation_required`, `campaign_id_required`, `invalid_status`). On `ok:false`, STOP — never call the http write.
3. `goalType` is carried through so the upsert never clears the campaign's goal when only the status changes. Pass the campaign's current goalType.
4. On `ok:true` call `email.set_campaign_status` with `{ handle, ...body }`.
