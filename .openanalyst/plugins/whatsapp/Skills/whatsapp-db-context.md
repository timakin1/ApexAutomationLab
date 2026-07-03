---
name: whatsapp-db-context
whenToUse: Use before reading WhatsApp contacts, chats, messages, aliases, automation settings, or run history from the local SQLite DB.
---

# WhatsApp DB Context

Read `DB/schema.md` before querying the SQLite DB. The database lives at:

`.openanalyst/plugins/whatsapp/db/whatsapp.sqlite`

## Query Order

1. Check `whatsapp.connection_status` for session readiness.
2. Use stable runtime tools when the user asks for current provider state.
3. Use SQLite for local contact/chat/message discovery and automation context.
4. If a table is empty, refresh through `whatsapp.list_messages` or the live
   Messages panel before concluding that no data exists.

## Grounding Rules

- Treat `whatsapp_messages`, `whatsapp_chats`, and `whatsapp_contacts` as cache,
  not guaranteed complete history.
- Prefer exact `chat_id` or contact ids over names.
- Resolve ambiguous names by asking the user or showing candidates.
- Keep recipient PII out of durable memory unless the user asks to remember it.
