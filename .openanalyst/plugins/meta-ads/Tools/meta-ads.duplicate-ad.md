---
name: meta_ads.duplicate_ad
whenToUse: Duplicate an ad (e.g. to copy a winning creative into another test), starts paused.
binding: script
target: app#duplicateAd
inputs: [id:string:required, statusOption:string]
returns: json
---
Duplicate an ad via the Graph `/copies` edge. `statusOption` default PAUSED. Returns `{ ok, copiedId, source }`.
