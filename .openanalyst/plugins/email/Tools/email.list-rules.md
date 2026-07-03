---
name: email.list_rules
whenToUse: Lazy expand read — the selected campaign's email rules. Feeds composeRuleRows.
binding: http
target: GET /v2/handles/:handle/campaigns/:campaignId/email-rules
inputs: [handle:string:required, campaignId:string:required]
returns: json
---
List the selected campaign's email rules (live 10x read; lazy).

1. `:handle` auto-fills from the project-bound Product Suite context; pass `campaignId`. JWT attached automatically.
2. Returns `{ ok, status, data }` with `{ rules: [...] }`.
3. Feed `data` into `email.compose_rule_rows`.
