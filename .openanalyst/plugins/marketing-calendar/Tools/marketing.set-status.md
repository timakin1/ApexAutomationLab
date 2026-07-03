---
name: marketing.set_status
whenToUse: When updating a calendar post's lifecycle status after attempting to publish it — set "posting" right before sending, then "posted" (with the live permalink) or "failed" (with the reason). Used by the post-to-social skill / Social Post Operator to round-trip the result back onto the calendar.
binding: script
target: set-status.ts
inputs: [id:string:required, status:string, permalink:string, error:string]
returns: json
---
Update one calendar post's lifecycle status in place, by `id`.

1. Runs `scripts/set-status.ts` with `{ id, status?, permalink?, error? }`.
2. `status` is the lifecycle value: `draft` | `scheduled` | `posting` | `posted` | `failed`. On success pass `permalink` (the published post URL); on failure pass `error` (a short reason). Setting `status:"posted"` clears any prior error.
3. Only the fields you pass are touched — the post's content, media, platform, date/time and legend are preserved.
4. Returns `{ ok, entry }`. Refresh the Calendar to see the new status colour.
