---
name: meta_ads.delete_ad
whenToUse: Delete an ad (irreversible). Prefer pausing if unsure.
binding: script
target: app#deleteAd
inputs: [id:string:required]
returns: json
---
Permanently delete an ad. Returns `{ ok, deleted:id }`. Consider meta_ads.set_ad_status (pause) to just stop delivery.
