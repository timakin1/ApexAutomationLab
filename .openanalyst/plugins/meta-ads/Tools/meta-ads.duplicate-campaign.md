---
name: meta_ads.duplicate_campaign
whenToUse: When the user duplicates/copies a campaign (e.g. to test a variant). Defaults to a deep copy (ad sets + ads), paused.
binding: script
target: app#duplicateCampaign
inputs: [id:string:required, deepCopy:boolean, statusOption:string]
returns: json
---
Duplicate a campaign via the Graph `/copies` edge.

- `deepCopy` (default true) also copies the campaign's ad sets and ads.
- `statusOption` (default PAUSED) — the copy starts paused so it doesn't spend until reviewed.
- Returns `{ ok, copiedId, source }`.
