---
name: email.create_rule
whenToUse: Write — create a campaign email rule. ONLY call after email.gate_rule_write returns ok:true AND no ruleId was supplied; pass that gate's body.
binding: http
target: POST /v2/handles/:handle/campaigns/:campaignId/email-rules
inputs: [handle:string:required, campaignId:string:required, trigger:string, delayMinutes:number, templateId:string, senderId:string, variableMappings:json, enabled:boolean]
returns: json
---
Create a campaign email rule (live 10x write — external_write risk).

1. GATED: run `email.gate_rule_write` first (it enforces the delay range + confirmed). Only when `ok:true` call this with `{ handle, campaignId, ...gate.body }`.
2. `:handle` auto-fills from the project-bound Product Suite context and `:campaignId` fills the path; the rule fields go in the body. JWT attached automatically.
3. Returns `{ ok, status, data }`.
