---
name: crm.context
whenToUse: When another app or the main chat needs a compact CRM context snapshot without loading the full CRM surface.
binding: script
target: context.ts
inputs: [root:string]
returns: json
---

Read CRM's compact project-scoped context snapshot, if present.

1. Runs `Scripts/context.ts`, reading `<projectRoot>/.openanalyst/plugin-store/crm.db`.
2. Returns `{ ok, pluginId, found, engine, snapshot, snapshotAt, keys }`.
3. Treat this as read-only context. For live OA-03 CRM data, prefer `crm.view`; for writes, use `crm.command`.
4. If `found:false`, open CRM or make a CRM runtime change first, then retry.
