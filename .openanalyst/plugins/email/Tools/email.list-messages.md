---
name: email.list_messages
whenToUse: Lazy expand read — recent delivery messages (limit 25) for the handle, correlated with events in the delivery timeline. GET ONLY — the port never sends.
binding: http
target: GET /v2/handles/:handle/email/messages?limit=25
inputs: [handle:string:required]
returns: json
---
List recent delivery messages (live 10x read; lazy, GET only).

1. `:handle` auto-fills from the project-bound Product Suite context; JWT attached automatically.
2. Returns `{ ok, status, data }` with `{ messages: [...] }`.
3. Feed `data` (with events) into `email.compose_delivery_timeline`. NOTE: there is intentionally NO POST to /email/messages — this plugin never sends email.
