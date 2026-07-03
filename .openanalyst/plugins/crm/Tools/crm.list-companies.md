---
name: crm.list_companies
whenToUse: When the user asks which companies/accounts are in the CRM.
binding: script
target: list-companies.ts
inputs: []
returns: json
---
List the companies in the CRM (local, portable).

Runs `scripts/list-companies.ts` → `[{ id, name, domain, employees }]`.
