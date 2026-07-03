---
name: crm.import_contacts
whenToUse: File-helper fallback for bulk importing contacts into CRM when the direct `crm.command` runtime is absent.
binding: script
target: import-contacts.ts
inputs: [data:string:required]
returns: json
---

Prefer `crm.command { command:"record.bulk_create", object:"person", payload }` for live OA-03 CRM imports when `crm.command` is visible. This helper uses the CRM script store, which writes `output/crm/state/crm.db` and migrates old JSON if needed.

1. Runs `Scripts/import-contacts.ts` with CSV or JSON contact data.
2. Creates companies as needed in `output/crm/state/crm.db`.
3. Returns `{ ok, added }`.
