---
id: plan-email-campaign
name: Plan Email Campaign
whenToUse: When the user wants to plan an email/outreach campaign AND see it on the marketing calendar — e.g. "plan a Black Friday email campaign for Nov 24 and put it on the calendar". Bridges the email plugin and the marketing calendar.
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

Plan an email campaign and place it on the marketing calendar — a cross-functional flow spanning the email plugin and this calendar.

The email plugin owns campaign internals (campaigns, senders, templates, email rules, domain identity) via its `email.*` tools and the control-plane routes `GET /v2/handles/:handle/campaigns`, `POST /v2/handles/:handle/campaigns`, etc. This calendar owns TIMING and the cross-channel view.

Steps:
1. CLARIFY the campaign: goal (e.g. PRODUCT_SALE), audience, offer, the email content, and the send window (startDate, optional endDate).
2. In the EMAIL plugin, create or identify the campaign — e.g. `email.create_campaign { campaignId, goalType, status }` (it requires `confirmed:true`). Capture the `campaignId`. If senders/templates/rules are missing, note that the campaign is "SETUP NEEDED" until it has at least one enabled email rule.
3. Place it on the calendar with `marketing.schedule_campaign { title, startDate, campaignId, endDate?, status?, goalType? }`. This stores the `campaignId` on a `kind:"campaign"` entry so the timing lives next to every other channel.
4. To review what is scheduled, call `marketing.list_campaigns` (calendar-side index) and, for live state, join each row's `campaignId` back to the email plugin's `email.list_campaigns` / `email.campaign_health`.
5. Avoid overlaps on the same channel; surface conflicts when scheduling. Pull workspace/project memory for prior campaign performance.

Boundaries:
- Validate `endDate` is on or after `startDate`.
- Do NOT send email from here — sending and rule/template/sender management belong to the email plugin (this calendar never POSTs to email routes). Confirm before deleting a scheduled entry.
- Keep recipient PII out of memory writes unless the user explicitly asked to remember it.
