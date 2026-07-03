---
name: meta_ads.duplicate_adset
whenToUse: Duplicate an ad set (deep copy with its ads), starts paused.
binding: script
target: app#duplicateAdSet
inputs: [id:string:required, statusOption:string]
returns: json
---
Duplicate an ad set via the Graph `/copies` edge (deep copy = its ads too). `statusOption` default PAUSED. Returns `{ ok, copiedId, source }`.
