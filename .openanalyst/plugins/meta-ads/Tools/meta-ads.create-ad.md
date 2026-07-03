---
name: meta_ads.create_ad
whenToUse: Create a new single-image link ad end to end (builds the ad creative + the ad) inside an ad set.
binding: script
target: app#createAd
inputs: [adsetId:string:required, name:string:required, pageId:string:required, link:string:required, imageUrl:string, imageHash:string, message:string, headline:string, description:string, callToAction:string, instagramActorId:string, status:string]
returns: json
---
Create an image ad.

1. Resolve `adsetId` (meta_ads.list_adsets) and `pageId` (meta_ads.list_pages).
2. Provide the creative: a public `imageUrl` OR an `imageHash` (meta_ads.list_ad_images), plus `message` (primary text), `headline`, `description`, the destination `link`, and a `callToAction` (e.g. SHOP_NOW, LEARN_MORE, SIGN_UP, BOOK_TRAVEL, DOWNLOAD, GET_OFFER, CONTACT_US, SUBSCRIBE).
3. Starts PAUSED. Returns `{ ok, adId, creativeId }`.

Builds the ad creative (object_story_spec link_data) then the ad. Video ads aren't supported yet.
