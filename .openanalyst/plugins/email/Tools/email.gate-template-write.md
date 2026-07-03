---
name: email.gate_template_write
whenToUse: ALWAYS run this before email.create_template OR email.update_template. One gate for both — confirmed-gate + template body build.
binding: script
target: app#gateTemplateWrite
inputs: [templateId:string, name:string, subject:string, html:string, text:string, confirmed:boolean]
returns: json
---
Confirmed-gate + template payload build (ports templatePayload + requireConfirmed).

1. Runs `scripts/app.ts` export `gateTemplateWrite`. Returns `{ ok:false, error:"confirmation_required" }` unless `confirmed===true`.
2. On ok, returns `{ ok:true, templateId, body:{ templateId, name, subject, html, text } }`.
3. ONLY when `ok:true`: to create, call `email.create_template` with `{ handle, ...body }`; to update an existing template, call `email.update_template` with `{ handle, templateId, ...body }`.
