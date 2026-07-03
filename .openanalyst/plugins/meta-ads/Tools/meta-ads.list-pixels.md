---
name: meta_ads.list_pixels
whenToUse: List the account's Meta pixels (event sources) so the user can pick one when building a website custom audience.
binding: script
target: app#listPixels
inputs: []
returns: json
---
Return the account's pixels: `{ ok, pixels:[{ id, name, lastFired }] }`.
