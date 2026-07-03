---
name: email.update_template
whenToUse: Write — update an email template. ONLY call after email.gate_template_write returns ok:true; pass that gate's body.
binding: http
target: PUT /v2/handles/:handle/email/templates/:templateId
inputs: [handle:string:required, templateId:string:required, name:string, subject:string, html:string, text:string]
returns: json
---
Update an email template (live 10x write).

1. GATED: run `email.gate_template_write` first (shared with create). Only when `ok:true` call this with `{ handle, templateId, ...gate.body }`.
2. `:handle` auto-fills from the project-bound Product Suite context and `:templateId` fills the path; the template fields go in the body. JWT attached automatically.
3. Returns `{ ok, status, data }`.
