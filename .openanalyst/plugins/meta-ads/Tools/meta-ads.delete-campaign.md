---
name: meta_ads.delete_campaign
whenToUse: When the user deletes a campaign. Irreversible on Meta — it also removes the campaign's ad sets and ads. Prefer pausing if the user is unsure.
binding: script
target: app#deleteCampaign
inputs: [id:string:required]
returns: json
---
Permanently delete a campaign (DELETE on the Graph object). Returns `{ ok, deleted:id }`. Consider meta_ads.set_campaign_status (pause) instead when the user only wants to stop delivery.
