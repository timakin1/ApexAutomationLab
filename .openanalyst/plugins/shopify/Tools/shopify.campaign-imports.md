---
name: shopify.campaign_imports
whenToUse: When the user asks about campaign spend / ROAS / MER / CAC, or the canvas needs the "Campaign Imports / Evidence" table. Lists local campaign-spend export files.
binding: script
target: app#campaignImports
inputs: []
returns: json
---
List local campaign-spend exports under the plugin's `data/imports` dir (direct port of Arjun's campaignImports(root)).

1. Runs `scripts/app.ts` export `campaignImports` — scans `.csv/.tsv/.xlsx/.xls/.json` files and returns `[{ id, title, type, status, use }]`.
2. Pure local FS read (no network). Feeds the "Campaign Imports / Evidence" table and the no-imports / low-stock recommendations. Drop a spend export in `data/imports` to unlock ROAS context.
