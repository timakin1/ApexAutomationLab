---
name: meta_ads.delete_adset
whenToUse: Delete an ad set (irreversible; removes its ads too). Prefer pausing if unsure.
binding: script
target: app#deleteAdSet
inputs: [id:string:required]
returns: json
---
Permanently delete an ad set. Returns `{ ok, deleted:id }`. Consider meta_ads.set_adset_status (pause) instead to just stop delivery.
