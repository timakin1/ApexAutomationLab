---
name: email.delete_rule
whenToUse: Write (destructive) — delete a campaign email rule. ONLY call after email.gate_rule_delete returns ok:true.
binding: http
target: DELETE /v2/handles/:handle/campaigns/:campaignId/email-rules/:ruleId
inputs: [handle:string:required, campaignId:string:required, ruleId:string:required]
returns: json
---
Delete a campaign email rule (live 10x write — destructive).

1. GATED: run `email.gate_rule_delete` first (confirmed:true). Only when `ok:true` call this with `{ handle, campaignId, ruleId }`.
2. `:handle` auto-fills from the project-bound Product Suite context and `:campaignId` + `:ruleId` fill the path; DELETE has no body. JWT attached automatically.
3. Returns `{ ok, status, data }`.
