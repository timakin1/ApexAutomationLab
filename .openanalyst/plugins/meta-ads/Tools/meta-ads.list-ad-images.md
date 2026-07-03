---
name: meta_ads.list_ad_images
whenToUse: List images already uploaded to the ad account so the user can reuse one in a new ad creative.
binding: script
target: app#listAdImages
inputs: []
returns: json
---
Return `{ ok, images:[{ hash, name, url }] }`. Use a `hash` as `imageHash` in meta_ads.create_ad, or provide a public `imageUrl` instead.
