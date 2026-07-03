---
name: email.gate_rule_delete
whenToUse: ALWAYS run this before email.delete_rule. Confirmed-gate for deleting a campaign email rule (destructive).
binding: script
target: app#gateRuleDelete
inputs: [campaignId:string:required, ruleId:string:required, confirmed:boolean]
returns: json
---
Confirmed-gate for rule delete (ports ruleDelete).

1. Runs `scripts/app.ts` export `gateRuleDelete`. Returns `{ ok:false, error:"confirmation_required" }` unless `confirmed===true`.
2. On ok, returns `{ ok:true, campaignId, ruleId }`.
3. ONLY when `ok:true`, call the http tool `email.delete_rule` with `{ handle, campaignId, ruleId }` (DELETE — destructive).
