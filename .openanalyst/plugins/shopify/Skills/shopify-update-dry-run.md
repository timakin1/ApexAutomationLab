---
id: shopify-update-dry-run
name: Shopify Update Dry-Run
whenToUse: When the user has approved a recommendation and wants the exact Shopify mutation prepared for review before it runs - product create/update, draft order, discount, webhook, metafield set, etc.
componentIds: [display.heading, display.status-chip, composite.result-card]
memoryScopes: [project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Default agent: `shopify-ops-auditor`.

Prepare and dry-run a Shopify write after the recommendation is clear. Block any
`confirmed:true` call until the user has explicitly approved the exact payload.

## Steps

1. **Restate recommendation** - one sentence: what is changing and why.
2. **Pick the Admin API tool** - use `shopify.admin_graphql` for GraphQL mutations or `shopify.admin_request` for REST writes.
3. **Build payload** - produce the exact query/variables or REST method/path/body JSON. Reference current values from `shopify.search_products`, `shopify.admin_graphql`, `shopify.admin_request`, or `shopify.get_product` so the diff is concrete.
4. **Risk review** - fill the `Templates/shopify-dry-run-payload.md` Risk Review section: product visibility, SEO, inventory, discounting, customer impact, and data integrity. Note rollback path.
5. **Dry run** - call the chosen Admin API tool with `dryRun:true` where available. Report any validation errors.
6. **Approval gate** - stop. Present the payload and dry-run result, then ask for explicit approval.
7. **Confirmed write** - only after approval, call the same tool with `confirmed:true`. Capture the response id and verification metric.

## Output

Use `Templates/shopify-dry-run-payload.md` end-to-end: Business Reason, Tool, Payload, Risk Review, Dry-Run Command, Confirmed Write (only after approval).

## Boundaries

- Never call `confirmed:true` without explicit user approval of this payload.
- Reads to confirm current state never need confirmation; do them freely before the dry-run.
