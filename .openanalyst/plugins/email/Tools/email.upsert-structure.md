---
name: email.upsert_structure
whenToUse: Write — create/update the campaign detail structure page. ONLY call after email.gate_structure_upsert returns ok:true; pass its { pageSlug, accessMode, schema } body.
binding: http
target: PUT /v2/handles/:handle/site-structure/campaigns/:campaignId
inputs: [handle:string:required, campaignId:string:required, pageSlug:string, accessMode:string, schema:json]
returns: json
---
Upsert the campaign detail structure (live 10x write).

1. GATED: run `email.gate_structure_upsert` first. Only when `ok:true` call this with `{ handle, campaignId, ...gate.body }` (the gate already parsed `schemaJson` into `schema`).
2. `:handle` auto-fills from the project-bound Product Suite context and `:campaignId` fills the path; `pageSlug`/`accessMode`/`schema` go in the body. JWT attached automatically.
3. Returns `{ ok, status, data }`.
