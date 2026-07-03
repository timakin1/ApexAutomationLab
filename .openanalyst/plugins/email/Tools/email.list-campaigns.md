---
name: email.list_campaigns
whenToUse: Eager read - list campaigns for the project-bound Product Suite handle. Feeds composeOverview + composeCampaignRows + the Campaigns native feature.
binding: http
target: GET /v2/handles/:handle/campaigns
inputs: [handle:string:required]
returns: json
---
List campaigns on the project-bound Product Suite handle (live 10x read).

1. `:handle` auto-fills from the project-bound Product Suite context; the JWT is attached automatically.
2. Returns the `{ ok, status, data }` envelope; `data` carries `{ campaigns: [...] }` (tolerant of items/data aliases).
3. Feed `data` into `email.compose_overview` / `email.compose_campaign_rows` / `email.summary`.
