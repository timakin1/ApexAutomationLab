---
name: crm.list_opportunities
whenToUse: When the user opens the Pipeline view or asks which deals are open. Lists opportunities with stage and amount.
binding: script
target: list-opportunities.ts
inputs: [stage:string]
returns: json
---
List the opportunities in the CRM (local, portable).

1. Runs `scripts/list-opportunities.ts` → `[{ id, name, stage, amount, probability, company, closeDate }]`.
2. The Pipeline feature uses this as its `listTool`.
3. The Account view derives the open-deal count from it.
