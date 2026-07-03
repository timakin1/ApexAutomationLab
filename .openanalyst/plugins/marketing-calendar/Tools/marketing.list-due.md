---
name: marketing.list_due
whenToUse: When checking which SCHEDULED posts are now due to publish — their scheduled date/time has passed and they're still status "scheduled". The Calendar's due banner and the publish-due flow call this; it's also safe to run on a recurring schedule (Schedule tab) as a heartbeat that surfaces due posts.
binding: script
target: list-due.ts
inputs: []
returns: json
---
List the scheduled posts that are now due to publish.

1. Runs `scripts/list-due.ts` (no inputs). Returns `{ ok, count, due:[{ id, title, platform, startDate, startTime, channel }] }` — entries whose `status` is `scheduled` and whose date/time has already passed, soonest first.
2. To publish them: for each `due[i]`, run the **post-to-social** skill and round-trip the result with `marketing.set_status`. The **publish-due** skill wraps this loop.
3. No inputs, read-only — safe to run on a recurring Schedule automation as a "what's due" heartbeat.
