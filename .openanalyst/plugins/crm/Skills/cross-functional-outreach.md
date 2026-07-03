---
id: cross-functional-outreach
name: Cross-Functional Outreach
whenToUse: When the user wants outreach to CRM contacts across CRM, Email, WhatsApp, Generative Studio, or project context.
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

CRM provides the audience and history. Other plugins perform delivery or media generation.

Recommended flow:

1. Ground in CRM: read `Index.md`, then `crm.view`.
2. Select real contacts from `person` rows and inspect related company/opportunity context.
3. Draft the message or prompt from known CRM/project context.
4. If the user wants Email, WhatsApp, or generated media, use only the visible tools from those plugins.
5. Confirm before more than a handful of recipients.
6. After an external plugin succeeds, log the action in CRM with a linked `note` or `task` through `crm.command`.

Boundaries:
- CRM never claims delivery by itself.
- Do not invent cross-plugin tools.
- Keep emails and phone numbers out of memory writes unless explicitly requested.
