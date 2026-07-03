---
name: whatsapp-script-authoring
whenToUse: Use when creating, modifying, debugging, or reusing WhatsApp plugin scripts for DB reads, provider actions, live UI automation, or scheduled bot workflows.
---

# WhatsApp Script Authoring

Do not write scripts from a blank page. Start from the closest file under
`Scripts/templates/`.

## Required Shape

Every reusable script should:

1. Accept a single structured input object.
2. Resolve project/plugin paths from the active project, not from hard-coded user
   folders.
3. Read `DB/schema.md` or import a local helper before querying SQLite.
4. Return JSON with `ok`, `summary`, and optional `data` or `error`.
5. Avoid secrets in stdout, files, or memory.
6. Write outputs only to `output/whatsapp` or the WhatsApp plugin folder.

## Template Choices

- Use `Scripts/templates/db-query-action.ts` for contact/chat/message discovery.
- Use `Scripts/templates/send-text-action.ts` for approved message sends.
- Use `Scripts/templates/live-cdp-action.ts` for live panel UI actions.

## Safety

- Draft or preview bulk actions before sending.
- Ask confirmation before message sends, media sends, reactions, status updates,
  logout, delete, or any action that changes another person's WhatsApp.
- Keep generated scripts small. If a selector, DB query, or API response fails,
  patch the script in place instead of creating a second version.
