---
id: dashboard-scheduling
name: Keep a Canvas artifact live and scheduled
whenToUse: When the user wants a Dashboard Canvas artifact to auto-update, save an analysis as a reusable script, or run it on a schedule.
componentIds: []
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Dashboard scheduling applies to Canvas artifacts only. Dashboard Apps are local utilities and are not published or scheduled as live pages.

1. Save repeatable analysis as a script under this plugin app's `Scripts/` folder or the project script structure.
2. The script should produce updated Canvas HTML/Markdown and write the full artifact back to the Dashboard Canvas path.
3. Publish the Canvas artifact only through the project-bound Product Suite handle and the real visible publish helpers/MCP catalog.
4. Schedule only standalone repeatable workflows: scripts or declared standalone capabilities that can run outside a live chat.

Manual refresh means running the script or workflow once. Scheduled refresh means the cron engine runs it later without a chat session.
