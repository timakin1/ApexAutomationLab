---
name: Send WhatsApp
whenToUse: Use when the user clearly asks to send a WhatsApp message or prepare a WhatsApp send workflow after readiness is confirmed.
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

# Send WhatsApp Messages

Use `whatsapp.send_text` only when the user clearly asks to send a WhatsApp message.

Before sending, call `whatsapp.connection_status` unless it was checked moments ago in the same turn. Send only when `canSendMessages` is true or a session status is Ready. A saved phone number or Authenticating session does not mean messages can send.

The tool can use the first ready session when `sessionId` is omitted. Ask for the destination number and message body if either is missing. Sending a message is an external write.

Do not mention implementation details, local endpoints, internal connector names, environment configuration, or low-level network errors. If WhatsApp is unavailable and no login is active, say "No phone connected. Open Accounts and create a QR login." If the login is restoring, say messages are blocked until WhatsApp is Ready.
