---
name: crm.data_version
whenToUse: Internal change token for CRM app refresh polling.
binding: script
target: data-version.ts
inputs: []
returns: json
---

When the live runtime is present, `crm.data_version` is supplied by the SQLite runtime and changes when `crm.command` mutates CRM tables in `output/crm/state/crm.db`.

This file script returns `{ version }` from `output/crm/state/crm.db` mtime, falling back to legacy `output/crm/state/crm.json` only before migration. It lets older portable helpers still trigger right-panel refreshes without creating a second CRM source.
