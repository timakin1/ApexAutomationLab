---
name: email.gate_rule_write
whenToUse: ALWAYS run this before email.create_rule OR email.update_rule. One gate for both — confirmed-gate + delay-range validation + body build.
binding: script
target: app#gateRuleWrite
inputs: [campaignId:string:required, ruleId:string, trigger:string, delayMinutes:number, templateId:string, senderId:string, variableMappingsJson:string, expectedVersion:number, enabled:boolean, confirmed:boolean]
returns: json
---
Confirmed-gate + rule payload build for rule create/update (ports rulePayload + requireConfirmed).

1. Runs `scripts/app.ts` export `gateRuleWrite`. Enforces the `LEAD_CAPTURED_DELAYED` `delayMinutes` 15..43200 range → `{ ok:false, error:"delay_minutes_out_of_range" }` when violated; `{ ok:false, error:"confirmation_required" }` when not confirmed.
2. On ok, returns `{ ok:true, campaignId, ruleId?, body:{ trigger, delayMinutes?, templateId, senderId, variableMappings, expectedVersion?, enabled? } }`.
3. ONLY when `ok:true`: if a `ruleId` was given, call `email.update_rule` with `{ handle, campaignId, ruleId, ...body }`; otherwise call `email.create_rule` with `{ handle, campaignId, ...body }`.
