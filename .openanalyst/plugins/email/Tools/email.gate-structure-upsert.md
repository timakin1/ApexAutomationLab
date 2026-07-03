---
name: email.gate_structure_upsert
whenToUse: ALWAYS run this before email.upsert_structure. Confirmed-gate + body builder for the campaign detail-page structure.
binding: script
target: app#gateStructureUpsert
inputs: [campaignId:string:required, pageSlug:string, accessMode:string, schemaJson:string, confirmed:boolean]
returns: json
---
Confirmed-gate + body build for campaign structure upsert (ports campaignStructureUpsert).

1. Runs `scripts/app.ts` export `gateStructureUpsert`. Parses `schemaJson` into `schema` (default `{ modules: [] }`); `accessMode` defaults to `FREE_WITH_LOGIN`.
2. On ok, returns `{ ok:true, campaignId, body:{ pageSlug, accessMode, schema } }`.
3. ONLY when `ok:true`, call the http tool `email.upsert_structure` with `{ handle, campaignId, ...body }`.
