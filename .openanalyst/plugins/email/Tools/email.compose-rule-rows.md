---
name: email.compose_rule_rows
whenToUse: When rendering the per-campaign email rules table inside an expanded campaign — normalize the campaign's rules list into rows.
binding: script
target: app#composeRuleRows
inputs: [rulesData:json]
returns: json
---
Normalize a campaign's GET /campaigns/:id/email-rules into rule rows (ports ruleRows()).

1. Pass the `email.list_rules` http result as `rulesData`.
2. Runs `scripts/app.ts` export `composeRuleRows`.
3. Returns `{ rows: [{ ruleId, trigger, templateId, senderId, enabled, version }] }`.
