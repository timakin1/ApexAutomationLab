---
name: meta_ads.list_ads
whenToUse: When the user asks which ads/creatives are running or which ads perform best, or drills into an ad set's ads. Lists ads with creative media, status, and performance.
binding: script
target: app#listAds
inputs: [rangeDays:number, adsetId:string, status:string, accountID:string, since:string, until:string]
returns: json
---
List ads on the configured Meta ad account (or within `adsetId`), joined with ad-level insights. Returns `{ ads: [{ id, name, status, effectiveStatus, adsetId, mediaType, imageUrl, videoUrl, videoId, thumbnailUrl, spend, impressions, clicks, ctr, cpc, conversions, roas, costPerConversion, updatedAt }] }`.
