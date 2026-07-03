---
id: connect-shopify
name: Connect Shopify
whenToUse: When the user wants to verify plugin wiring and walk the store connection - check status, confirm shop domain / API version / token presence, identify missing scopes, or troubleshoot a failing connection.
componentIds: [display.heading, display.status-chip, display.empty-state, composite.result-card]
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

Verify Shopify plugin wiring and guide the store connection.

## Steps

1. Call `shopify.connection_status`. If `connected:false`, tell the user to open the Shopify plugin Account tab and enter the `.myshopify.com` domain plus app Client ID and Client Secret. Stop until they reconnect, then rerun the status check.
2. If `connected:true`, call `shopify.admin_rest { path:"shop.json" }`, read safe shop metadata, and call `shopify.set_connection_meta { shopName, shopDomain, currency }`.
3. Confirm the connected shop domain, API version, credential mode (`admin_token` or `client_credentials`), and the most likely missing scopes for the operator's stated objective. Read scopes back with `shopify.admin_graphql` using `query { currentAppInstallation { accessScopes { handle } } }`.
4. Report a clean readiness summary: shop, currency, mode, scopes present vs needed, and next action.

## Boundaries

- Never echo the access token, client secret, or token suffixes in the reply.
- This skill never writes to Shopify; if a scope is missing, point the user back to the Account tab to update credentials.
