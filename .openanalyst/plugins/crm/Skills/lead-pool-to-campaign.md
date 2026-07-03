---
id: lead-pool-to-campaign
name: Lead Pool To Email Campaign
whenToUse: When the user wants to turn CRM leads into a running email campaign or nurture sequence.
componentIds: [display.heading, display.kpi-stat, display.status-chip, composite.result-card]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

CRM owns the lead pool. Email owns sending and campaign automation. The main chat orchestrates with visible tools only.

Recommended flow:

1. Read `Index.md`, then read CRM with `crm.view`.
2. Build the pool from real `person`, `company`, and `opportunity` rows. Confirm the audience count and a sample.
3. Save a reusable CRM view with `crm.command { command:"view.save", payload }` when useful.
4. Qualify recipients: exclude rows without email/phone as needed and anyone the user says should not be contacted.
5. Use Email plugin tools only if they are visible. Run any confirmation gate first, then create the campaign/template/rules with real ids.
6. After Email succeeds, log activity back into CRM with `crm.command record.create` on `note` or create `task` follow-ups.

Boundaries:
- Never claim an email was sent until Email reports success.
- Do not invent Email, marketing, or CRM tool names.
- Confirm before any bulk outreach.
- Keep recipient emails and phone numbers out of memory writes unless explicitly requested.
