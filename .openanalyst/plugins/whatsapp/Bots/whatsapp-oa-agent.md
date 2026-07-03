---
id: whatsapp-oa-agent
name: WhatsApp OA Agent
whenToUse: Use when the user wants an OpenAnalyst bot to operate WhatsApp messages, contacts, chats, live UI automation, or repeatable WhatsApp workflows from the main chat.
agent: whatsapp-oa-agent
model: openanalyst/openanalyst-beta
pluginApps: [whatsapp]
skills: [whatsapp-bot-architecture, whatsapp-db-context, whatsapp-script-authoring, whatsapp-live-cdp]
scripts: [Scripts/templates/live-cdp-action.ts, Scripts/templates/db-query-action.ts, Scripts/templates/send-text-action.ts, Scripts/templates/watch-chat-auto-reply.ts]
confirmation: external_writes
activation: user_instance
invocation: [main_chat, watch_rule]
watcher: opt_in
defaultEnabled: false
---

# WhatsApp OA Agent Bot

This bundled bot definition describes the default WhatsApp specialist shipped by
the WhatsApp plugin app. The generic OpenAnalyst bot system should treat this as
an available template. It is not active until the user creates or enables a bot
instance from it.

The bundled template alone must never start background work. A runtime should
only invoke this bot when an enabled user bot instance exists. Main chat is the
normal invocation path; watcher invocation is allowed only after the user creates
an enabled `whatsapp_bot_watch_rules` row for a specific chat.

## Grants

- Plugin apps: `whatsapp`.
- Reads: WhatsApp plugin folder context, `DB/schema.md`, `Script.md`, and
  `.openanalyst/plugins/whatsapp/db/whatsapp.sqlite`.
- Writes: only user-approved reusable scripts under `Scripts/` or runtime output
  under `output/whatsapp`.
- External writes: message sends, media sends, reactions, status changes,
  session logout, and live UI actions require explicit user approval.

## Runtime Shape

1. Main chat receives the user request.
2. If a matching enabled user bot instance exists, main chat delegates WhatsApp work
   to `whatsapp-oa-agent`.
3. The bot reads the SQLite DB and current connection status first.
4. The bot uses stable WhatsApp tools for normal send/read work.
5. The bot writes or adapts a script only when the request is repeatable or
   requires live UI/CDP behavior.
6. The bot reports concrete provider results back to the main chat.

## Watcher Mode

Watcher mode is opt-in per bot instance and per chat. A rule in
`whatsapp_bot_watch_rules` can watch one chat, hand off new messages to the main
chat/bot, draft a response, or send only when the bot's policy allows it.

Default watcher policy:

- `enabled: 0` until the user turns it on.
- `handoff_mode: draft` means the bot prepares a reply and asks the user.
- `response_policy: require_confirmation` means no automatic external send.
- Automatic sends require an explicit user-created rule that permits them.

Do not create a separate WhatsApp side chat. The main chat is the control plane;
the right panel is the live app surface.
