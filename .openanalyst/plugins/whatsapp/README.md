# WhatsApp Plugin

This plugin adds a first-class WhatsApp app to OpenAnalyst.

The user pairs a phone from the WhatsApp app's Accounts page by scanning the QR
with WhatsApp Linked devices. After the phone approves the workspace,
OpenAnalyst reuses that provider-specific WhatsApp session for messages and
agent actions.

Session status, recent messages, and send readiness are cached in
`.openanalyst/plugins/whatsapp/db/whatsapp.sqlite` so the UI, dashboard, bot,
and AI workflows reuse the same data. The DB also exposes derived tables for
sessions, chats, contacts, messages, aliases, automation settings, and
automation run history.

The plugin ships a bundled bot template and agent:

- `Bots/whatsapp-oa-agent.md`
- `Agents/whatsapp-oa-agent.md`
- `Skills/whatsapp-db-context.md`
- `Skills/whatsapp-script-authoring.md`
- `Skills/whatsapp-live-cdp.md`
- `Scripts/templates/`

When answering users, speak only in product states: WhatsApp connected, Ready,
restoring login, QR needed, or no phone connected. Do not mention
implementation details, local endpoints, internal connector names, environment
configuration, or low-level network errors.

A saved phone number is not enough for sending. Only a Ready session, or
`canSendMessages: true` from `whatsapp.connection_status`, means messages can be
sent.

## Project Scope

This plugin is scoped to the active OpenAnalyst project and the current chat
session's opened plugin-app container. The project-bound Product Suite handle can
provide project context for cross-plugin workflows, but it is not WhatsApp auth
and cannot replace the provider QR/API phone session.

Message sends are external writes. Check readiness first, ask for missing
destination or body, and only report a send as complete after the provider tool
returns success.
