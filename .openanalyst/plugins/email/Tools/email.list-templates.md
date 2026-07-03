---
name: email.list_templates
whenToUse: Eager read - the project-bound Product Suite handle's email templates. Feeds composeTemplateRows + the Templates table.
binding: http
target: GET /v2/handles/:handle/email/templates
inputs: [handle:string:required]
returns: json
---
List email templates on the project-bound Product Suite handle (live 10x read).

1. `:handle` auto-fills from the project-bound Product Suite context; JWT attached automatically.
2. Returns `{ ok, status, data }`; `data` carries `{ templates: [...] }`.
3. Feed `data` into `email.compose_template_rows`.
