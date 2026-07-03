---
name: email.update_rule
whenToUse: Write — update a campaign email rule (optimistic concurrency via expectedVersion). ONLY call after email.gate_rule_write returns ok:true AND a ruleId was supplied; pass that gate's body.
binding: http
target: PUT /v2/handles/:handle/campaigns/:campaignId/email-rules/:ruleId
inputs: [handle:string:required, campaignId:string:required, ruleId:string:required, trigger:string, delayMinutes:number, templateId:string, senderId:string, variableMappings:json, expectedVersion:number, enabled:boolean]
returns: json
---
Update a campaign email rule (live 10x write).

1. GATED: run `email.gate_rule_write` first (shared with create). Only when `ok:true` (with a `ruleId`) call this with `{ handle, campaignId, ruleId, ...gate.body }`.
2. `:handle` auto-fills from the project-bound Product Suite context and `:campaignId` + `:ruleId` fill the path; the rule fields (incl. `expectedVersion`) go in the body. JWT attached automatically.
3. Returns `{ ok, status, data }`.
