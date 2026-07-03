---
name: whatsapp-bot-architecture
whenToUse: Use before designing or modifying WhatsApp bot behavior, plugin grants, automation settings, or agent handoff behavior.
---

# WhatsApp Bot Architecture

WhatsApp is the first bundled example of the generic OpenAnalyst bot structure.

## Layers

- Plugin app: owns UI, local server, SQLite DB, runtime tools, and templates.
- Agent: `Agents/whatsapp-oa-agent.md`, the OpenCode-style specialist prompt.
- Bot: `Bots/whatsapp-oa-agent.md`, the persistent template that binds agent,
  plugin grants, confirmation policy, skills, and script templates.
- Main chat: delegates to the bot and shows final user-facing results.

## Bot Definition Contract

Bot markdown frontmatter supports:

- `id`: stable bot id.
- `name`: display name.
- `agent`: agent id to delegate to.
- `model`: preferred model, usually `openanalyst/openanalyst-beta` unless the
  user overrides it.
- `pluginApps`: plugin app grants.
- `skills`: skills the bot should read before acting.
- `scripts`: templates or reusable scripts the bot can adapt.
- `confirmation`: write safety policy.
- `activation`: `user_instance` means the bundled bot is only a template until a
  user creates or enables a bot instance.
- `invocation`: allowed invocation paths such as `main_chat` and `watch_rule`.
- `watcher`: `opt_in` means chat watching is available but disabled until the
  user creates an enabled per-chat rule.
- `defaultEnabled`: whether the bundled bot starts enabled.

The body explains the runtime shape and safety policy. A user-created bot should
reuse this structure and change grants/prompt only as needed.

The main chat should only delegate to this bot when an enabled user-created bot
instance matches the request. Watch automation should only run when
`whatsapp_bot_watch_rules.enabled = 1` for that bot and chat.
