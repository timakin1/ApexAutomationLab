---
id: manage-contacts
name: Manage Contacts
whenToUse: When the user wants to add, find, update, or relate companies, people, and opportunities in CRM.
componentIds: [display.heading, composite.result-card, display.status-chip]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Read `Index.md` first. For live OA-03 CRM work, prefer `crm.view` for reads and `crm.command` for writes.

1. Find records by reading `crm.view` and filtering rows by `object` (`company`, `person`, or `opportunity`).
2. Add a company with `crm.command { command:"record.create", object:"company", payload }`.
3. Add a person with `crm.command { command:"record.create", object:"person", payload }`; link a company with `company_id`.
4. Add an opportunity with `crm.command { command:"record.create", object:"opportunity", payload }`; link `company_id` and `point_of_contact_id` when known.
5. Update records with `crm.command { command:"record.update", object, id, payload }`.
6. Use legacy `crm.list_contacts`, `crm.add_contact`, and related file helpers only if the runtime tools are absent or the user explicitly asks for portable file state.

Boundaries:
- Confirm before deleting any record.
- Keep emails and phone numbers out of memory writes unless the user asked to remember a specific contact.
