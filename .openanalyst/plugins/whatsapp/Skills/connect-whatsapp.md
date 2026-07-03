---
name: Connect WhatsApp
whenToUse: Use when the user wants to connect WhatsApp, create a QR login, scan a linked-device code, or check phone-session readiness.
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

# Connect WhatsApp

Use `whatsapp.connect_session` when the user wants to connect WhatsApp or scan a QR code.

Before reporting the connection state, call `whatsapp.connection_status`. Treat `canSendMessages: true` or a Ready session as the only state that means WhatsApp can send messages.

Workflow:

1. Create or reuse the named WhatsApp session.
2. Start the session.
3. Fetch the QR code.
4. Ask the user to scan it from WhatsApp > Linked devices > Link a device.
5. Poll/list sessions until the session status is `ready`.

Do not stop, delete, or logout sessions during normal refreshes. The phone login should stay available across app refreshes and tab switches.

Do not mention implementation details, local endpoints, internal connector names, environment configuration, or low-level network errors. If WhatsApp is unavailable and no login is active, say "No phone connected. Open Accounts and create a QR login." If a phone number is saved but the session is not Ready, say the login is restoring and messages are not enabled yet.
