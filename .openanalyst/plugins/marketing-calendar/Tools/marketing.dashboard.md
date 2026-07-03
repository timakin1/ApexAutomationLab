---
name: marketing.dashboard
whenToUse: When the user opens the Marketing Calendar Dashboard or asks "what's on today / this week / coming up". Returns the schedule bucketed into Today, the next 7 days, Later, plus planning recommendations.
binding: script
target: dashboard.ts
inputs: []
returns: json
---
Build the Marketing Calendar Dashboard data.

1. Runs `scripts/dashboard.ts`, which reads the local `output/marketing-calendar/state/entries.json`.
2. Returns `{ today, upcoming, future, recommendations }`:
   - `today` — entries whose window covers today.
   - `upcoming` — entries starting within the next 7 days.
   - `future` — entries starting later than 7 days out.
   - `recommendations` — short planning nudges derived from the schedule.
3. The Dashboard renders each bucket as its own section (see views/account.json).
   Every row carries a `when` label (e.g. "Mar 14 · in 3d") for the card eyebrow.
