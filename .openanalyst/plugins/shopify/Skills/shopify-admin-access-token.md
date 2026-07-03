---
id: shopify-admin-access-token
name: Shopify Admin Access Token
whenToUse: When any Shopify Admin API call needs authentication, an Admin access token is missing or expired, or the connected store uses Shopify app Client ID and Client Secret credentials. Use before shopify.admin_graphql, shopify.admin_rest, shopify.admin_request, shopify.search_products, shopify.dashboard, or shopify.sync.
componentIds: [display.status-chip, composite.result-card]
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

Resolve Shopify Admin API authentication for the active store without exposing
the Client Secret or generated Admin access token.

## Steps

1. Call `shopify.connection_status` before any Admin API read or write.
2. Use the plugin's token-backed tools for Admin API work:
   - `shopify.admin_graphql { query, variables }` for GraphQL reads and mutations.
   - `shopify.admin_rest { path }` for REST GET reads.
   - `shopify.admin_request { method, path, params?, body?, confirmed? }` for token-backed REST endpoints beyond GET.
   - `shopify.search_products { query, first? }` for live paginated catalog search outside the cached snapshot.
   - `shopify.dashboard` and `shopify.sync` for dashboard refreshes.
3. Let the backend resolve credentials for every tool call. If a saved Admin API token exists, the backend uses it. If no usable token exists but Client ID and Client Secret are saved, the backend mints an Admin access token with Shopify's client credentials grant.
4. If a tool returns `not_connected`, a token error, or an expired-token style failure, rerun `shopify.connection_status`, then retry after the user reconnects or refreshes credentials in the Account tab.
5. For scope errors, inspect available scopes with `shopify.admin_graphql`.
6. For writes, prepare the exact payload, show it to the user, and wait for explicit approval before calling any mutation or `confirmed:true`.

## Boundaries

- Never ask the model/user to paste a generated Admin access token if Client ID and Client Secret are already connected.
- Never echo the Client Secret, Admin access token, authorization headers, or token suffixes in chat, page payloads, logs, memory, or artifacts.
- Do not manually call Shopify's token endpoint from chat. Script tools call the plugin auth resolver and let the backend mint/cache/refresh tokens server-side.
- Do not persist generated access tokens. They are backend-only and cached in memory until near expiry.
