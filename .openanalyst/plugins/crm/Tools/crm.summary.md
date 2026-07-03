---
name: crm.summary
whenToUse: When the user opens the CRM account view or asks for a pipeline overview. Returns headline counts and pipeline value.
binding: script
target: summary.ts
inputs: []
returns: json
---
Summarize the CRM workspace (local, portable).

1. Runs `scripts/summary.ts`, returning `{ companyCount, personCount, openOpportunities, pipelineValue, wonValue, currency }` from the plugin's local store.
2. The Account view binds these to the Overview KPIs.
