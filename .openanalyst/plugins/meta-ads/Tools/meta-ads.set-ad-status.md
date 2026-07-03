---
name: meta_ads.set_ad_status
whenToUse: Pause or resume an ad.
binding: script
target: app#setAdStatus
inputs: [id:string:required, status:string, paused:boolean]
returns: json
---
Pause/resume an ad. Pass `status` (ACTIVE | PAUSED) or `paused`. Returns `{ ok, id, updated }`.
