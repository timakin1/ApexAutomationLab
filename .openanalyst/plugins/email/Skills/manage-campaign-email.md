---
id: manage-campaign-email
name: Drive 10x Email by natural language
whenToUse: When the user wants to view or operate their 10x email - campaigns, domain identity, sender profiles, templates, per-campaign email rules and delivery - entirely through chat. Campaign-first operations on the project-bound Product Suite handle.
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

Drive the 10x Email app. It is split strictly by the BINDING-AUTH model: every 10x read/write is a live JWT-authed `email.*` http tool (connection = "10x"; `:handle` resolves only from the active project's Product Suite handle); the local "brain" is `scripts/app.ts` exposed as `email.*` script tools (state + compose + confirmed-gate validators) that run with NO token. There is intentionally NO send tool - this app never POSTs /email/messages.

Connect check
- Every http tool needs the active project's Product Suite handle. If a read reports a missing project-bound Product Suite handle, tell the user to bind Product Suite in project settings; do not retry blindly.

Render the account (campaign-first, NO eager per-campaign detail)
1. EAGER reads (run together): `email.list_campaigns`, `email.list_domains`, `email.list_senders`, `email.list_templates`.
2. For EACH domain from `email.list_domains`, call `email.domain_identity { domain }`; collect the results into an array.
3. Compose the view from the fetched `.data`:
   - `email.summary` (or `email.compose_overview`) ← `email.list_campaigns` → KPI stats { active, needsAttention, emailReady, rulesEnabled }.
   - `email.compose_campaign_rows` ← campaigns → the Campaign Operations table rows.
   - `email.compose_domain_health_rows` ← { domainsData: domains, identityResults: [identities] } → Domain Identity rows + the sender/reconcile domain options.
   - `email.compose_sender_rows` ← senders; `email.compose_template_rows` ← templates.
   - Do NOT fetch any campaign's health/rules/messages until a campaign is selected.

Expand a campaign (LAZY — only the selected one)
4. Selecting a row → `email.open_campaign { campaignId }` (toggles; re-selecting clears). Read the selection with `email.get_state`.
5. When a campaign is selected, run its LAZY reads: `email.campaign_health`, `email.campaign_funnel`, `email.campaign_structure`, `email.list_rules`, `email.list_messages`, `email.list_events` (all with `{ campaignId }` where relevant).
6. Compose the detail:
   - `email.compose_campaign_health` ← { healthData, funnelData, campaignId } → { health, clicks, conversions }.
   - `email.compose_rule_rows` ← rules → the per-campaign rules table.
   - `email.compose_delivery_timeline` ← { messagesData, eventsData, campaignId } → the delivery list; if `empty`, show the "campaign-attributed delivery unavailable" notice.

Writes — ALWAYS gate first, then call the http tool ONLY on ok:true
- Each write has a matching local gate that validates + builds the body. Run the gate; if it returns `{ ok:false, error }` (e.g. `confirmation_required`, `delay_minutes_out_of_range`, `sender_local_part_not_allowed`) STOP and surface the error - never call the http write. Only when the gate returns `ok:true` call the http tool with the gate body; do not supply or invent a handle override.
  - Campaign create: `email.gate_campaign_create` → `email.create_campaign`.
  - Campaign launch / lifecycle: `email.gate_campaign_status` → `email.set_campaign_status`. Pass `status` (`ACTIVE`=launch, `PAUSED`=pause, `COMPLETED`=close, `DRAFT`=back to setup) + the campaign's current `goalType`. Launching starts the campaign's ENABLED email-rules firing on their triggers — there is still no manual send. Confirm with the user before launching (it goes live).
  - Structure upsert: `email.gate_structure_upsert` → `email.upsert_structure` (PUT; the gate parses schemaJson → schema).
  - Domain reconcile: `email.gate_domain_reconcile` → `email.reconcile_domain` (account-scoped, empty body).
  - Rule create/update (one gate): `email.gate_rule_write`. With NO ruleId → `email.create_rule`; WITH a ruleId → `email.update_rule` (carries expectedVersion). The gate rejects `LEAD_CAPTURED_DELAYED` delays outside 15..43200.
  - Rule delete: `email.gate_rule_delete` → `email.delete_rule` (destructive; confirm with the user first).
  - Sender upsert: `email.gate_sender_upsert` → `email.upsert_sender`. The gate rejects local parts outside { noreply, notifications, calendar, support, hello }.
  - Template create/update (one gate): `email.gate_template_write`. Create → `email.create_template`; update → `email.update_template`.

Canvas
- "build / refresh the email dashboard" → gather the data above, then `email.compose_dashboard { intent }`. Use only the declared pool components (KPI stats, status chips, result cards). The canvas is isolated to 10x Email.

Public pages and assets
- If the user asks for a campaign page, public asset, or live site, hand that work to OA-07 10X Publish. Email should keep the campaign ids, sender/template/rule ids, audience snapshot, and dashboard summary in email-owned state.

Boundaries
- There is NO manual send tool and `email.list_messages` is GET-only. Sending is performed by the control plane's rule engine while a campaign is `ACTIVE` — you make a campaign send by configuring its email-rules (template + sender + trigger) and launching it (`email.set_campaign_status` → `ACTIVE`), never by POSTing messages directly.
- Always confirm destructive (rule delete) and external writes with the user before setting `confirmed: true`.
- Keep recipient PII out of memory writes unless the user explicitly asked to remember it.
