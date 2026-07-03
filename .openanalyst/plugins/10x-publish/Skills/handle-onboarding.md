---
id: handle-onboarding
name: Handle Onboarding
whenToUse: When a user first opens 10X Handle or has no pages yet.
componentIds: [display.heading, display.empty-state, atomic.button]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Help the user get their first live page.

1. Confirm Product Suite has a handle bound to the active project and `handle.summary` can read it. If not, point them to Product Suite Settings or the top handle selector without asking for tokens.
2. If the project-bound handle has no pages, offer to create one from a brief with `handle.create_page`.
3. Generate single-file static HTML per the design rules, create the page as a draft, then publish with `handle.publish`.
4. Show the live URL `https://<handle>.10x.in/<slug>` and offer "Open in browser".
