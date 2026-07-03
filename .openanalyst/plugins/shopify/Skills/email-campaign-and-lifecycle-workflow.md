---
id: email-campaign-and-lifecycle-workflow
name: Email Campaign & Lifecycle Workflow
whenToUse: When the user is planning an email / SMS / lifecycle motion and wants a send-readiness QA brief - segment definition, exclusions, link/UTM QA, send approval gates.
componentIds: [display.heading, display.status-chip, composite.result-card]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Default agent: `shopify-lifecycle-crm-agent`.

Produce a lifecycle execution brief and QA artifact for an email, SMS, or
lifecycle motion.

## Required Inputs

- Lifecycle trigger, campaign goal, send / activation date, owner, promoted product or offer.
- Shopify customer and order context for segment reasoning where available.
- ESP/CRM evidence imported into `data/imports`: campaign exports, segment definitions, exclusion lists, suppression notes, link maps, send checklists, approval screenshots.
- Measurement plan, UTM map, expected post-send reporting fields.

## Verification Flow

1. **Shopify side** - use `shopify.admin_graphql` for cohort queries and full pulls when the snapshot is stale.
2. **External evidence** - use `shopify.campaign_imports` for ESP/CRM exports.
3. **Separate** planned lifecycle strategy from verified send readiness.
4. **Block** when segment proof, exclusions, suppression logic, link map, or send checklist is absent.
5. **Do not claim** Klaviyo, HubSpot, or any ESP/CRM campaign is scheduled, approved, or send-ready unless supplied evidence proves it.

## CRM Write-Back

After the brief is complete, prepare the CRM additions. Do not call any CRM tools
until the user confirms the summary.

## Output

Use `Templates/lifecycle-campaign-brief.md`.

## Boundaries

- This skill produces a plan and QA; it never sends from Klaviyo, HubSpot, or another ESP/CRM.
- CRM write-back is gated on explicit user approval.
