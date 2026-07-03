---
id: manage-records
name: Manage the CRM by natural language
whenToUse: When the user wants to create or update CRM records, custom fields, views, imports, exports, searches, 10X handle imports, or pipeline movement from chat.
componentIds: [display.heading, composite.result-card, display.status-chip]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep engine instructions, skills, agents, memory, and reusable scripts inside `.openanalyst/plugins/crm`. Keep CRM runtime records, projects, exports, and generated outputs inside `output/crm`, with `output/crm/state/crm.db` as the source of truth.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Read `Index.md` first. OA-03 CRM has one preferred live runtime and one file-helper fallback.

Preferred live runtime:
- Read with `crm.view`.
- Write with `crm.command`; AI-created leads, custom fields, saved views, imports, CRM projects, and pipeline changes must be stored in `output/crm/state/crm.db` so the CRM UI immediately shows them.
- Use runtime objects `company`, `person`, `opportunity`, `task`, `note`, and `automation`.

Fallback/file context:
- File helpers such as `crm.list_records`, `crm.add_record`, `crm.import_records`, `crm.summary`, and `crm.render_block` operate through `Scripts/` and use the same `output/crm/state/crm.db` store, with old `crm.json` data migrated when present.
- Use those helpers only when the runtime tools are absent or when the user is explicitly working with file/script workflows. Do not create a second live CRM source outside `output/crm/state/crm.db`.
- Tool markdown files describe capabilities and bindings. They do not authorize invented tool calls.

## Runtime Patterns

Create one record:

`crm.command { command:"record.create", object:"person", payload:"{\"first_name\":\"Ada\",\"last_name\":\"Lovelace\",\"emails\":\"ada@example.com\",\"source\":\"manual\"}" }`

Bulk import:

`crm.command { command:"record.bulk_create", object:"person", payload:"{\"records\":[...]}" }`

Update:

`crm.command { command:"record.update", object:"opportunity", id:"...", payload:"{\"stage\":\"won\"}" }`

Create or update a view:

`crm.command { command:"view.save", payload:"{\"object\":\"person\",\"label\":\"Warm leads\",\"mode\":\"table\",\"filters\":{},\"sort\":[{\"key\":\"updated_at\",\"direction\":\"desc\"}]}" }`

Add or edit a field:

`crm.command { command:"field.update", object:"person", payload:"{\"key\":\"program\",\"label\":\"Program\",\"type\":\"text\"}" }`

## Project Separation

CRM supports multiple CRM projects inside the active project database. Each project keeps isolated object definitions, fields, views, records, relations, and timeline entries in `output/crm/state/crm.db`. If the user imports a Product Suite/handle CRM as a separate CRM project, create or select that project through `crm.command` or CRM scripts, then write the imported records into that project's object tables while preserving `source`, `source_id`, and `external_id`.

## 10X Handle Sync

CRM reuses the Product Suite handle/PAT/MCP connection bound to the active project. It does not ask for separate CRM 10X credentials.

1. Check availability with `crm.tenx_platform_status` or `crm.sync_10x_platform` when visible.
2. Discover tools with `crm.tenx_platform_tools { filter:"crm contacts companies opportunities audience", limit:"200" }`.
3. Pick only an exact returned tool name.
4. Call it through `crm.tenx_platform_call { toolName, toolArgs }`.
5. Normalize real returned records into CRM with `crm.command`, usually `record.bulk_create`.
6. Preserve provenance: `source:"10x"`, `source_id:<active handle>`, and `external_id:<remote id>` when available.

Never guess MCP tool names. If the catalog does not return a needed CRM/contact/company/opportunity tool, say it is absent.

## Boundaries

- Confirm before deleting records, fields, objects, or large audiences.
- Read before writing. Use real ids and real counts.
- CRM selects people and logs activity. Other plugins send, generate, or publish.
- Keep emails and phone numbers out of memory writes unless the user explicitly asks to remember a specific contact.
