# OA-03 CRM

System plugin id: OA-03
Plugin id: crm
Internal role: workspace CRM, audience source, pipeline system, and cross-plugin people graph

OA-03 CRM is the active project's customer/contact system. It owns people, companies, opportunities, tasks, notes, CRM automation rules, filtered audiences, and outreach history. Other plugins may consume CRM audiences, but CRM remains the source of truth for who the people are and what happened with them.

## Engine Priority

Read this file first for CRM work, then read the smallest relevant set of capital-start Markdown files, Skills, Agents, Tools metadata, Scripts, Views, workspace SQLite state, and `output/crm` runtime files. Do not invent CRM tools from prose. Only call real runtime tools that are visible in the current tool schema/session.

## Data Planes

CRM has three distinct planes. Keep them separate.

- Primary runtime: project output SQLite at `output/crm/state/crm.db`, exposed through real runtime tools `crm.view` and `crm.command`. The CRM plugin app and the AI both read and write this same runtime surface first.
- File-driven context and fallback helpers: `Skills/`, `Agents/`, `Tools/`, `Scripts/`, `Views/`, `Home/`, and `About/` live in `.openanalyst/plugins/crm`; fallback runtime files live under `output/crm/`. These files teach the engine how CRM works and provide fallback/script workflows. Tool markdown files are metadata, not agent-created tools.
- Project-bound 10X handle/MCP source: CRM can reuse the active project's Product Suite handle and PAT/MCP connection. Discover available handle tools with `crm.tenx_platform_tools`, call only exact returned tool names through `crm.tenx_platform_call`, and then normalize real returned CRM/contact/company/opportunity data into CRM-owned records.

## Session And Project Scope

CRM can be opened in a right-panel app container for one chat session, while another chat session may have a different set of opened plugin apps. Treat opened app ids as session-scoped priority context, not global desktop state. Switching chat sessions switches the active plugin-app container.

CRM definitions, skills, agents, tools metadata, memory/learning files, and reusable scripts live under `.openanalyst/plugins/crm`. CRM projects, records, produced exports, dashboard artifacts, sync snapshots, media/uploads, and runtime output live under `output/crm`, with `output/crm/state/crm.db` as the source-of-truth database. Never write generated output into the plugin definition folder, and never read from or write to another project's plugin folder, output folder, memory files, or remembered right-panel app set.

Each active project is bound to one Product Suite handle. CRM and every other plugin app in that project must use that project-bound handle/MCP context. Do not create CRM-local handle overrides, borrow a handle from another project, or use stale handle state from another session.

## Primary Runtime

Use the SQLite runtime when the CRM app or chat needs live CRM state.

- Read the current CRM surface with `crm.view`.
- Mutate CRM records, leads, contacts, companies, opportunities, tasks, notes, custom fields, saved views, and imports with `crm.command` so the UI reads the same SQLite state the AI wrote.
- Supported `crm.command` commands include `record.create`, `record.bulk_create`, `record.update`, `record.delete`, `view.save`, `field.update`, `automation.create`, `automation.update`, `automation.delete`, `job.run_due`, `sync.run`, `sync.apply_remote`, `sync.mark_pushed`, `webhook_source.upsert`, `webhook_source.delete`, and `webhook.ingest`.
- Standard runtime objects are `company`, `person`, `opportunity`, `task`, `note`, and `automation`.
- Remote/imported rows should preserve source identity with `source`, `source_id`, and `external_id` when those fields are available.

## File-Driven CRM

Use file-driven scripts and tool metadata for engine understanding, fallback workflows, portable context, dashboard composition, and cross-plugin snapshots.

- `Tools/*.md` files describe capabilities and UI bindings. They do not create callable tool names by themselves.
- `Scripts/*.ts` files are reusable helpers the engine may run through core file/shell/runtime paths when appropriate.
- `Views/account.json`, `Views/canvas.json`, `Features/routes.json`, and `Home/home.json` describe the UI surface.
- Legacy `output/crm/state/crm.json` may be migrated on first use. Treat it as old fallback/portable context only; do not create AI-generated leads, fields, views, or imported CRM projects only in JSON. The live state belongs in `output/crm/state/crm.db`.

## 10X Handle And MCP

CRM does not create a separate 10X login. It consumes the active project's Product Suite handle/PAT/MCP context.

Recommended flow:

1. Check status with `crm.tenx_platform_status` or `crm.sync_10x_platform` when available.
2. Discover live handle tools with `crm.tenx_platform_tools { filter?: "crm contacts companies opportunities", limit?: "200" }`.
3. Pick only a returned tool name. Never guess names such as `crm_fetch_contacts` unless the catalog returned that exact name.
4. Call the selected tool with `crm.tenx_platform_call { toolName, toolArgs }`.
5. Normalize returned records into CRM with `crm.command`, usually `record.bulk_create` or repeated `record.create`, preserving `source: "10x"`, `source_id: <handle>`, and `external_id`.
6. If the user asks for a separate imported CRM project, create that separation through `crm.command` or the CRM script store so the project appears in `output/crm/state/crm.db` and the UI reads the same source.

## Cross-Plugin Workflows

CRM can provide filtered people lists to other plugins, but the main chat orchestrates the workflow.

- Email plugin sends email. CRM selects/logs people; it does not claim delivery.
- WhatsApp plugin sends WhatsApp messages. CRM provides phone-bearing audiences; it does not send unless WhatsApp tools are available.
- Generative Studio creates images/media. CRM can provide recipients and personalization fields; it does not generate media.
- Dashboard can visualize CRM outputs. CRM can compose its own pipeline dashboard without publishing it as a CRM app.

Confirm audience size and content before bulk outreach. Keep emails and phone numbers out of memory writes unless the user explicitly asks to remember a specific contact.

## Skills

- `Skills/manage-records.md`: Core CRM CRUD, runtime vs file-helper boundaries, handle sync, import/export/search.
- `Skills/manage-contacts.md`: Contact and company management.
- `Skills/manage-pipeline.md`: Opportunity and stage/pipeline management.
- `Skills/pipeline-dashboard.md`: CRM dashboard composition.
- `Skills/lead-pool-to-campaign.md`: CRM audience to Email campaign.
- `Skills/cross-functional-outreach.md`: CRM plus Email/Understand/other plugin workflows.

## Agents

- `Agents/data-steward.md`: Import, clean, dedupe, enrich, and restructure CRM data.
- `Agents/sales-assistant.md`: Work individual contacts, companies, and follow-ups.
- `Agents/pipeline-analyst.md`: Analyze pipeline and deal movement.
- `Agents/lifecycle-marketer.md`: Convert CRM audiences into cross-plugin campaigns.

## Tools Metadata

Tool files describe capabilities and UI bindings. They are metadata, not callable tool schemas by themselves. Prefer `crm.view` and `crm.command` for live SQLite state when available; use file tools as declared fallback helpers.

Key runtime/materialized names:

- `crm.view`
- `crm.command`
- `crm.tenx_platform_status`
- `crm.tenx_platform_tools`
- `crm.tenx_platform_call`
- `crm.sync_10x_platform`

Key file metadata groups:

- Records: `crm.add-record.md`, `crm.update-record.md`, `crm.delete-record.md`, `crm.list-records.md`, `crm.get-record.md`, `crm.import-records.md`, `crm.export-records.md`
- Contacts: `crm.add-contact.md`, `crm.list-contacts.md`, `crm.get-contact.md`, `crm.import-contacts.md`
- Structure: `crm.create-project.md`, `crm.switch-project.md`, `crm.create-object.md`, `crm.list-objects.md`, `crm.add-field.md`, `crm.edit-field.md`, `crm.remove-field.md`, `crm.create-view.md`, `crm.set-filter.md`
- Cross-plugin/context: `crm.context.md`, `crm.read-plugin-context.md`, `crm.understand-project.md`, `crm.email-contact.md`

## Runtime Boundary

The CRM folder teaches the engine what CRM can do and where files live. Runtime calls still come from core tools, real MCP tools, or materialized OpenAnalyst runtime tools. If a needed CRM source/tool is absent from the visible runtime/session, say it is absent instead of scanning broadly or inventing paths.
