---
name: crm.list_contacts
whenToUse: When the user opens the Contacts view or asks who is in the CRM. Lists people with their company and role.
binding: script
target: list-contacts.ts
inputs: [query:string, companyId:string]
returns: json
---
List the people in the CRM (local, portable).

1. Runs `scripts/list-contacts.ts` → `[{ id, name, company, jobTitle, email, status }]`.
2. The Contacts feature uses this as its `listTool` (a table of people).
3. The Account view derives the person count from it.
