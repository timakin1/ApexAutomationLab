# WhatsApp SQLite Schema

Database path:

`.openanalyst/plugins/whatsapp/db/whatsapp.sqlite`

The runtime creates the database on demand. Scripts should tolerate empty tables
and refresh through WhatsApp tools before assuming no data exists.

## Tables

### whatsapp_cache

The raw normalized cache blob.

- `key TEXT PRIMARY KEY`
- `value TEXT NOT NULL`
- `updated_at INTEGER NOT NULL`

### whatsapp_sessions

Derived from provider sessions.

- `id TEXT PRIMARY KEY`
- `name TEXT NOT NULL`
- `status TEXT NOT NULL`
- `phone TEXT`
- `push_name TEXT`
- `connected_at TEXT`
- `last_active TEXT`
- `created_at TEXT`
- `updated_at TEXT`
- `raw_json TEXT NOT NULL`
- `cache_updated_at INTEGER NOT NULL`

### whatsapp_chats

Derived from cached messages.

- `id TEXT PRIMARY KEY`
- `name TEXT`
- `type TEXT`
- `last_message_at INTEGER`
- `last_message_preview TEXT`
- `raw_json TEXT NOT NULL`
- `cache_updated_at INTEGER NOT NULL`

### whatsapp_contacts

Derived from cached messages.

- `id TEXT PRIMARY KEY`
- `phone TEXT`
- `name TEXT`
- `push_name TEXT`
- `display_name TEXT`
- `raw_json TEXT NOT NULL`
- `cache_updated_at INTEGER NOT NULL`

### whatsapp_messages

Recent cached messages.

- `id TEXT PRIMARY KEY`
- `session_id TEXT`
- `chat_id TEXT`
- `contact_id TEXT`
- `direction TEXT NOT NULL`
- `type TEXT`
- `body TEXT`
- `timestamp INTEGER`
- `from_me INTEGER NOT NULL`
- `from_id TEXT`
- `to_id TEXT`
- `raw_json TEXT NOT NULL`
- `cache_updated_at INTEGER NOT NULL`

### whatsapp_contact_aliases

User or bot learned aliases.

- `alias TEXT PRIMARY KEY`
- `contact_id TEXT NOT NULL`
- `source TEXT NOT NULL DEFAULT 'user'`
- `updated_at INTEGER NOT NULL`

### whatsapp_automation_settings

Per-bot automation controls.

- `id TEXT PRIMARY KEY`
- `enabled INTEGER NOT NULL DEFAULT 0`
- `mode TEXT NOT NULL DEFAULT 'manual'`
- `confirmation TEXT NOT NULL DEFAULT 'external_writes'`
- `allowed_chats TEXT NOT NULL DEFAULT '[]'`
- `blocked_chats TEXT NOT NULL DEFAULT '[]'`
- `quiet_hours TEXT NOT NULL DEFAULT '{}'`
- `updated_at INTEGER NOT NULL`

### whatsapp_bot_watch_rules

Per-bot, per-chat watcher rules. These are inactive unless a user-created bot
instance enables them.

- `id TEXT PRIMARY KEY`
- `bot_id TEXT NOT NULL`
- `chat_id TEXT NOT NULL`
- `enabled INTEGER NOT NULL DEFAULT 0`
- `handoff_mode TEXT NOT NULL DEFAULT 'draft'`
- `trigger_json TEXT NOT NULL DEFAULT '{}'`
- `response_policy TEXT NOT NULL DEFAULT 'require_confirmation'`
- `created_at INTEGER NOT NULL`
- `updated_at INTEGER NOT NULL`

### whatsapp_automation_runs

Audit log for bot automation attempts.

- `id TEXT PRIMARY KEY`
- `bot_id TEXT`
- `status TEXT NOT NULL`
- `intent TEXT`
- `target_json TEXT NOT NULL DEFAULT '{}'`
- `result_json TEXT NOT NULL DEFAULT '{}'`
- `created_at INTEGER NOT NULL`
- `updated_at INTEGER NOT NULL`
