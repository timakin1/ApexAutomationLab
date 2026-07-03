---
name: crm.add_contact
whenToUse: File-helper fallback for adding a person/contact to CRM when the direct `crm.command` runtime is absent.
binding: script
target: add-contact.ts
inputs: [name:string:required, email:string, jobTitle:string, company:string]
returns: json
---

Prefer `crm.command { command:"record.create", object:"person", payload }` for live OA-03 CRM state when `crm.command` is visible. This helper uses the CRM script store, which writes `output/crm/state/crm.db` and migrates old JSON if needed.

1. Runs `Scripts/add-contact.ts` with `{ name, email, jobTitle, company }`.
2. Creates the company if it does not exist.
3. Persists to `output/crm/state/crm.db`.
4. Returns `{ ok, contact }`.
