---
id: crm-and-lead-management-workflow
name: CRM & Lead Management Workflow
whenToUse: When the user wants to audit lead handling, customer-data hygiene, routing logic, or CRM handoff quality around Shopify acquisition flows.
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

Review lead or signup workflows for duplicates, missing fields, weak routing,
risky suppressions, and poor lifecycle follow-up. Produce a practical CRM ops
report.

## Steps

1. **Customer pulls** - use `shopify.admin_graphql` for full customer and order pulls, or `shopify.sync` to refresh the cached snapshot first.
2. **CRM evidence** - `shopify.campaign_imports` lists CRM exports under `data/imports`.
3. **Hygiene scan** - count duplicate contacts, missing email, missing tags, invalid phone, and suppression errors.
4. **Routing & scoring** - review imported routing logic, gaps, misroutes, and recommended scoring/routing changes.
5. **Lifecycle implications** - contacts missing welcome flow, missing post-purchase flow, churned contacts not in reactivation.
6. **Risky changes** - flag every change that could break a flow or violate consent. Mark approval required.
7. **Next actions** - owner and due date per action.

## CRM Write-Back

After the CRM ops report is complete, prepare the CRM additions. Do not call any
CRM tools until the user confirms the summary.

## Output

Use `Templates/crm-ops-report.md`. Always include data completeness, missing context, next review.

## Boundaries

- This skill never deletes or merges customer records; recommendations only.
- Any Shopify customer-side write goes through `shopify-update-dry-run`.
- CRM write-back is gated on explicit user approval.
