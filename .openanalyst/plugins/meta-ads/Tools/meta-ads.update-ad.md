---
name: meta_ads.update_ad
whenToUse: Rename an ad or change its status.
binding: script
target: app#updateAd
inputs: [id:string:required, name:string, status:string]
returns: json
---
Partial update of one ad (name and/or status). `status` = ACTIVE | PAUSED. Returns `{ ok, id, updated }`.
