---
name: email.list_events
whenToUse: Lazy expand read — delivery events (limit 100) for the handle, correlated with messages in the delivery timeline.
binding: http
target: GET /v2/handles/:handle/email/events?limit=100
inputs: [handle:string:required]
returns: json
---
List delivery events (live 10x read; lazy).

1. `:handle` auto-fills from the project-bound Product Suite context; JWT attached automatically.
2. Returns `{ ok, status, data }` with `{ events: [...] }`.
3. Feed `data` (with messages) into `email.compose_delivery_timeline`.
