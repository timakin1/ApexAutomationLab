---
name: email.get_state
whenToUse: When you need the current local UI state of the email app — specifically which campaign (if any) is currently selected/expanded. Read this before deciding whether to run the per-campaign expand reads.
binding: script
target: app#getState
inputs: []
returns: json
---
Read the plugin's local UI state (portable, host-free).

1. Runs `scripts/app.ts` export `getState`; creates `output/email/state/ui.json` with `{ version:1, selectedCampaignId:"" }` on first load (mkdir recursive).
2. Returns `{ version, selectedCampaignId }`. A non-empty `selectedCampaignId` means the campaign-detail expand reads (health/funnel/structure/rules/messages/events) should run for that id.
