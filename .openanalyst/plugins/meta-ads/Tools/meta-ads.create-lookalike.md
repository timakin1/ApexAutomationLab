---
name: meta_ads.create_lookalike
whenToUse: Build a lookalike audience from an existing source audience (e.g. purchasers), for a country at a chosen ratio.
binding: script
target: app#createLookalike
inputs: [sourceAudienceId:string:required, name:string, country:string, ratio:number]
returns: json
---
Create a lookalike audience.

- `sourceAudienceId` = an existing custom audience id (use meta_ads.list_audiences to find it).
- `country` ISO code (default US). `ratio` 0.01–0.20 (1%–20%; default 0.01 = closest match).
- Returns `{ ok, id, source }`.
