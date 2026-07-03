---
name: email.compose_overview
whenToUse: When building the campaign summary stats block (Active / Needs attention / Email-ready / Rules enabled). Same output as email.summary; use either.
binding: script
target: app#composeOverview
inputs: [campaignsData:json]
returns: json
---
Build the campaign summary stats from GET /campaigns JSON (ports campaignRows() + the stats reducer).

1. Pass the `email.list_campaigns` http result as `campaignsData`.
2. Runs `scripts/app.ts` export `composeOverview`; derives readiness (READY when emailRuleCount>0 else SETUP NEEDED) and sums enabled rules.
3. Returns `{ active, needsAttention, emailReady, rulesEnabled }`.
