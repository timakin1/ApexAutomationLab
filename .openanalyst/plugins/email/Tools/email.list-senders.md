---
name: email.list_senders
whenToUse: Eager read - the project-bound Product Suite handle's sender profiles. Feeds composeSenderRows + the Senders table.
binding: http
target: GET /v2/handles/:handle/email/senders
inputs: [handle:string:required]
returns: json
---
List sender profiles on the project-bound Product Suite handle (live 10x read).

1. `:handle` auto-fills from the project-bound Product Suite context; JWT attached automatically.
2. Returns `{ ok, status, data }`; `data` carries `{ senders: [...] }`.
3. Feed `data` into `email.compose_sender_rows`.
