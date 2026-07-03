---
id: campaign-from-crm-leads
name: Campaign from CRM Leads (audience + automation)
whenToUse: When the user wants to build or run an email campaign whose audience comes from the CRM — "create a campaign for our new leads and automate it", "set up a nurture sequence for the proposal-stage pool", "use my CRM segment as this campaign's audience". This is the email side of the CRM↔Email cross-functional flow (see CRM's lead-pool-to-campaign).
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

Build a campaign whose **audience is a CRM lead pool** and whose follow-ups run automatically. You own sending and automation; CRM owns the audience. Read CRM cross-plugin (read-only); never write into the CRM's folder or call its write tools — hand changes back through the chat for the CRM side to log.

Flow:
1. **PULL the audience from CRM** (read-only): `email.read_plugin_context { pluginId:"crm" }` to see the active CRM project, its objects, and the current segment/view. Ask the user (or the CRM side) which pool/segment is the audience and confirm the count before creating anything that sends.
2. **CONNECT check.** Every `email.*` http read/write needs the active project's Product Suite handle; if a read reports a missing project-bound Product Suite handle, tell the user to bind Product Suite in project settings - don't retry blindly.
3. **CREATE the campaign**: `email.gate_campaign_create` → `email.create_campaign`. Build its structure with `email.gate_structure_upsert` → `email.upsert_structure`.
4. **SENDER + TEMPLATES**: `email.gate_sender_upsert` → `email.upsert_sender` (local part ∈ { noreply, notifications, calendar, support, hello }); `email.gate_template_write` → `email.create_template` / `email.update_template` for each step's copy. Personalize from the CRM fields you read (name, company, stage) — but keep recipient PII out of memory.
5. **AUTOMATE**: add the nurture rules with `email.gate_rule_write` → `email.create_rule`, each pointing at a real `templateId` + `senderId` from the live lists. `LEAD_CAPTURED_DELAYED` `delayMinutes` must be 15..43200 — let the gate reject out-of-range. A typical sequence: welcome → value (1–2 days) → CTA (4–5 days). Read back with `email.list_rules` + `email.compose_rule_rows`.
6. **REPORT + hand back to CRM.** Read `email.campaign_health` / `email.campaign_funnel` for the selected campaign (`email.open_campaign` → `email.get_state`). Return the real campaign id, rule ids, and delivery stats so the CRM side can log `email.sent` activity and advance stages. Don't claim delivery the route didn't confirm.

Boundaries:
- NEVER send email directly — there is no send tool; the platform delivers via the rules. `email.list_messages` is read-only.
- Gate every write; only set `confirmed:true` after the user agrees to that specific write.
- Cross-plugin is READ-ONLY from here: `email.read_plugin_context { pluginId:"crm" }` reads CRM; you never call `crm.*` write tools — the CRM side owns its records.
- File scope: write the campaign brief / audience snapshot / exports into the EMAIL plugin's own folder (its side-chat session), not the CRM's.
- Real data and honest empty states; keep recipient PII out of memory unless the user explicitly asks to remember it.
