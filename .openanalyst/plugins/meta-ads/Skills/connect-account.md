---
id: connect-account
name: Connect Account
whenToUse: When the user wants to connect a Meta ad account or fix a failing connection.
componentIds: [display.heading, display.empty-state, atomic.button]
memoryScopes: [project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Help the user connect their Meta ad account.

1. Show the access-token connection form in the account view.
2. The token is verified with a real Marketing API call, then the Meta ad account is discovered from that token before saving safe metadata.
3. Store only safe metadata; keep the raw token in the vault, never echoed back.
4. Once connected, run meta_ads.summary to pull live data, then offer to compose the dashboard.

Boundaries:
- The token needs `ads_read` / `read_insights` scopes.
- Keep the raw token out of the page, logs, and memory writes.
