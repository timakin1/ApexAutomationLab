---
name: marketing.summary
whenToUse: When the user opens the Marketing Calendar Dashboard or asks for a planning overview. Returns headline counts by status.
binding: script
target: summary.ts
inputs: []
returns: json
---
Summarize the marketing calendar.

1. Runs `scripts/summary.ts`, which counts the local `output/marketing-calendar/state/entries.json` by status.
2. Returns `{ planned, inProgress, published, thisMonth, total }`.
3. The Dashboard binds these to the Overview KPIs (see views/account.json). The
   counts are computed locally — no API route — so they always reflect the user's
   own schedule.
