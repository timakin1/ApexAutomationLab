---
name: meta_ads.create_website_audience
whenToUse: Create a WEBSITE custom audience to retarget pixel traffic (e.g. "everyone who visited", or "visited /checkout in the last 30 days").
binding: script
target: app#createWebsiteAudience
inputs: [name:string:required, pixelId:string, retentionDays:number, urlContains:string]
returns: json
---
Create a website custom audience from a pixel.

- `pixelId` optional — defaults to the account's first pixel (use meta_ads.list_pixels to choose).
- `retentionDays` 1–180 (default 30) — how long a visitor stays in the audience.
- `urlContains` optional — only include visitors whose page URL contains this (e.g. "/checkout"); omit for all visitors.
- Returns `{ ok, id, pixelId, retentionDays }`.
