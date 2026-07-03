---
name: meta_ads.list_audiences
whenToUse: When the user asks about audiences / custom audiences / retargeting lists on the ad account.
binding: script
target: app#listAudiences
inputs: []
returns: json
---
List the account's custom + saved audiences → `{ audiences: [{ id, name, subtype, size, status, updatedAt }] }`.
