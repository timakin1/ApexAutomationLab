---
name: meta_ads.update_audience
whenToUse: Rename or re-describe a custom/lookalike audience.
binding: script
target: app#updateAudience
inputs: [id:string:required, name:string, description:string]
returns: json
---
Partial update of an audience (name and/or description). Returns `{ ok, id, updated }`.
