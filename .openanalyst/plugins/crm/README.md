# OA-03 CRM

OA-03 CRM is the workspace-local customer system for OpenAnalyst. It owns companies, people, opportunities, tasks, notes, filtered audiences, activity history, and CRM automation for the active project.

Read `Index.md` first for engine behavior. The short version:

- Live app state is project output SQLite at `output/crm/state/crm.db`, exposed through `crm.view`, `crm.command`, and `crm.data_version`.
- `Skills/`, `Agents/`, `Tools/`, `Scripts/`, `Views/`, `Home/`, and `About/` are file-driven engine context and fallback workflows.
- `Tools/*.md` files describe capabilities and UI bindings. They are not permission to invent tool names.
- Legacy `output/crm/state/crm.json` data is migrated when present. New CRM projects and records belong in `output/crm/state/crm.db`.
- CRM may discover the active project's Product Suite MCP catalog through the 10X socket, but it must call only returned MCP tool names.

## Features

- Records for companies, people, opportunities, tasks, notes, and automation rules.
- Custom fields and saved views through the SQLite runtime.
- Filtered CRM audiences for Email, WhatsApp, Generative Studio, Dashboard, and future plugin workflows.
- CRM-owned pipeline dashboard composition through `crm.compose_dashboard`.
- 10X handle/MCP discovery for importing real returned CRM/contact/company/opportunity data into CRM-owned records.

## Runtime Commands

Use `crm.view` to read the full CRM surface. Use `crm.command` to mutate live state.

Important commands:

- `record.create`
- `record.bulk_create`
- `record.update`
- `record.delete`
- `view.save`
- `field.update`
- `automation.create`
- `automation.update`
- `automation.delete`
- `job.run_due`
- `sync.run`
- `sync.apply_remote`
- `sync.mark_pushed`
- `webhook_source.upsert`
- `webhook_source.delete`
- `webhook.ingest`

Standard runtime objects are `company`, `person`, `opportunity`, `task`, `note`, and `automation`.

## File Helpers

The files in `Scripts/` operate on the same output SQLite store and are useful for fallback, exports, small scripts, and project-readable context. Prefer `crm.view` and `crm.command` for the right-panel app and main chat when they are present.

## Boundaries

CRM provides audiences and logs activity. Email sends email, WhatsApp sends WhatsApp messages, Generative Studio creates media, and Dashboard visualizes or opens CRM outputs. Confirm bulk outreach before handing a CRM audience to another plugin.
