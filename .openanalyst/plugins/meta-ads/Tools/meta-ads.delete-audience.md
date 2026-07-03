---
name: meta_ads.delete_audience
whenToUse: Delete a custom/lookalike audience (irreversible).
binding: script
target: app#deleteAudience
inputs: [id:string:required]
returns: json
---
Permanently delete an audience. Returns `{ ok, deleted:id }`.
