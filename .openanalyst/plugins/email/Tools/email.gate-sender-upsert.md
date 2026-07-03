---
name: email.gate_sender_upsert
whenToUse: ALWAYS run this before email.upsert_sender. Confirmed-gate + allowed-local-part validation + body build for a sender profile.
binding: script
target: app#gateSenderUpsert
inputs: [senderId:string:required, domain:string, localPart:string, displayName:string, replyTo:string, purposesJson:string, enabled:boolean, confirmed:boolean]
returns: json
---
Confirmed-gate + sender payload build (ports senderUpsert).

1. Runs `scripts/app.ts` export `gateSenderUpsert`. The `localPart` must be one of the allowed set (noreply / notifications / calendar / support / hello) → otherwise `{ ok:false, error:"sender_local_part_not_allowed" }`. Not confirmed → `{ ok:false, error:"confirmation_required" }`.
2. On ok, returns `{ ok:true, senderId, body:{ senderId, domain, localPart, displayName?, replyTo?, purposes, enabled? } }`.
3. ONLY when `ok:true`, call the http tool `email.upsert_sender` with `{ handle, senderId, ...body }`.
