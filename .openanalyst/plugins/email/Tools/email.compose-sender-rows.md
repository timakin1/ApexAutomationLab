---
name: email.compose_sender_rows
whenToUse: When rendering the Sender Profiles table — normalize the live senders list into rows.
binding: script
target: app#composeSenderRows
inputs: [sendersData:json]
returns: json
---
Normalize GET /email/senders into sender rows (ports senderRows()).

1. Pass the `email.list_senders` http result as `sendersData`.
2. Runs `scripts/app.ts` export `composeSenderRows`; falls back to `localPart@domain` when `fromEmail` is absent.
3. Returns `{ rows: [{ senderId, fromEmail, status, purposes, enabled }] }`.
