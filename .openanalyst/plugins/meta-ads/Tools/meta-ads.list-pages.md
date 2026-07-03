---
name: meta_ads.list_pages
whenToUse: List the Facebook Pages (and any linked Instagram accounts) usable as ad identity when creating an ad.
binding: script
target: app#listPages
inputs: []
returns: json
---
Return `{ ok, pages:[{ id, name, instagramId, instagramUsername }] }`. Needs pages_show_list permission on the token. A page id is required to create an ad.
