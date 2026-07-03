# Script

This file is the reusable-script path index for this plugin app.

`Script.md` stores script references and reuse notes. Do not put long script bodies here. Put executable scripts in `Scripts/` or another explicit project/plugin script folder, then record the path here.

A reusable script can be Python, TypeScript, JavaScript, or any runtime that fits the task and the active project. Use small parameterized scripts with placeholders for user, project, handle, credential, IDs, filters, dates, file paths, collection IDs, campaign IDs, and other runtime values.

Record each durable script with:

- Path: the exact project/plugin-relative script path.
- Runtime: Python, TypeScript, JavaScript, or another supported runtime.
- Purpose: the repeatable action it performs.
- Inputs/placeholders: values the engine should fill at run time.
- Outputs/state: files, DB rows, assets, memory, or external systems it updates.
- Real calls: exact visible runtime tools, MCP catalog tool names, APIs, or files it relies on.
- Reuse rule: when future chats should run it as-is, modify it, or do a one-off action instead.

When a script becomes useful beyond the current pass, also write the script path into Memory.md or Learnings.md so future sessions can find and reuse or update it quickly.

## Bundled Script Contracts

- Path: `Scripts/lib/whatsapp-agent-runtime.ts`
  Runtime: TypeScript.
  Purpose: Shared structural types and result helpers for WhatsApp bot-authored scripts.
  Inputs/placeholders: None directly; imported by templates.
  Outputs/state: None.
  Real calls: None.
  Reuse rule: Import this from generated WhatsApp scripts instead of inventing new result and live-action shapes.

- Path: `Scripts/templates/db-query-action.ts`
  Runtime: Bun TypeScript.
  Purpose: Query WhatsApp contacts and chats from the local SQLite DB.
  Inputs/placeholders: `projectDir`, `query`, optional `limit`.
  Outputs/state: JSON result with matching contacts and chats; read-only.
  Real calls: Reads `.openanalyst/plugins/whatsapp/db/whatsapp.sqlite`.
  Reuse rule: Copy/adapt for contact, chat, and message lookup scripts.

- Path: `Scripts/templates/send-text-action.ts`
  Runtime: Bun TypeScript.
  Purpose: Send a confirmed WhatsApp text through the ready local session.
  Inputs/placeholders: `projectDir`, `phoneOrChatId`, `text`, optional `sessionId`, `confirmed`.
  Outputs/state: Provider send result and updated WhatsApp cache.
  Real calls: `connectionStatus` and `sendText` from `Scripts/app.ts`.
  Reuse rule: Use for approved single-recipient sends; for bulk sends, wrap it with preview and per-recipient audit.

- Path: `Scripts/templates/live-cdp-action.ts`
  Runtime: Bun TypeScript.
  Purpose: Structural template for live Messages panel CDP-style actions.
  Inputs/placeholders: `chatName`, optional `message`, `confirmed`, and an injected `LiveRuntime`.
  Outputs/state: JSON result; may change the live WhatsApp UI after confirmation.
  Real calls: Host-provided live observe/action runtime.
  Reuse rule: Use for UI-only actions such as opening chats, reactions, attachments, and status interactions.

- Path: `Scripts/templates/watch-chat-auto-reply.ts`
  Runtime: Bun TypeScript.
  Purpose: Structural watcher template for a user-enabled bot instance that monitors one chat and hands off or drafts replies.
  Inputs/placeholders: `projectDir`, `botId`, `chatId`, optional `since`, `dryRun`, `confirmed`.
  Outputs/state: JSON result and an optional `whatsapp_automation_runs` audit row.
  Real calls: Reads WhatsApp SQLite tables; sends only through approved provider tools after confirmation.
  Reuse rule: Use when a user asks to configure a bot to watch a specific WhatsApp chat.
