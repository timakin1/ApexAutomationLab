---
name: meta_ads.set_adset_status
whenToUse: Pause or resume an ad set.
binding: script
target: app#setAdSetStatus
inputs: [id:string:required, status:string, paused:boolean]
returns: json
---
Pause/resume an ad set. Pass `status` (ACTIVE | PAUSED) or `paused` (true = PAUSED). Returns `{ ok, id, updated }`.
