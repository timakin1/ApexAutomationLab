---
name: email.create_template
whenToUse: Write — create an email template (subject/html/text). ONLY call after email.gate_template_write returns ok:true; pass that gate's body.
binding: http
target: POST /v2/handles/:handle/email/templates
inputs: [handle:string:required, templateId:string, name:string, subject:string, html:string, text:string]
returns: json
---
Create an email template (live 10x write).

1. GATED: run `email.gate_template_write` first. Only when `ok:true` call this with the gate body; do not supply a handle override.
2. `:handle` auto-fills from the project-bound Product Suite context; the template fields go in the body. JWT attached automatically.
3. Returns `{ ok, status, data }`.
