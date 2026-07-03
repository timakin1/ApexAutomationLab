---
name: email.campaign_structure
whenToUse: Lazy expand read — the selected campaign's current detail-page structure (pageSlug/accessMode/schema), used to prefill the structure-upsert form.
binding: http
target: GET /v2/handles/:handle/site-structure/campaigns/:campaignId
inputs: [handle:string:required, campaignId:string:required]
returns: json
---
Read the selected campaign's site structure (live 10x read; lazy).

1. `:handle` auto-fills from the project-bound Product Suite context; pass `campaignId`. JWT attached automatically.
2. Returns `{ ok, status, data }` with `{ pageSlug, accessMode, schema }`.
3. Use `data` to prefill the structure-upsert form fields; the write goes through `email.gate_structure_upsert` → `email.upsert_structure`.
