---
name: email.upsert_sender
whenToUse: Write — create/update a sender profile. ONLY call after email.gate_sender_upsert returns ok:true (it enforces the allowed local parts); pass that gate's body.
binding: http
target: PUT /v2/handles/:handle/email/senders/:senderId
inputs: [handle:string:required, senderId:string:required, domain:string, localPart:string, displayName:string, replyTo:string, purposes:json, enabled:boolean]
returns: json
---
Upsert a sender profile (live 10x write — external_write risk).

1. GATED: run `email.gate_sender_upsert` first (it enforces noreply/notifications/calendar/support/hello). Only when `ok:true` call this with `{ handle, senderId, ...gate.body }`.
2. `:handle` auto-fills from the project-bound Product Suite context and `:senderId` fills the path; the sender fields go in the body. JWT attached automatically.
3. Returns `{ ok, status, data }`.
