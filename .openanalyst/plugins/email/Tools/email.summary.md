---
name: email.summary
whenToUse: When the user opens the email account view or asks for a campaigns overview. Returns the headline KPI stats. Pass it the campaigns list (email.list_campaigns) result.
binding: script
target: app#summary
inputs: [campaignsData:json]
returns: json
---
Summarize the email workspace (pure transform of fetched campaigns JSON).

1. First call `email.list_campaigns` (http) to get the live campaigns; pass its result as `campaignsData`.
2. Runs `scripts/app.ts` export `summary`, returning `{ active, needsAttention, emailReady, rulesEnabled }`.
3. The Account view binds these to the Overview KPIs.
