---
name: marketing.add_entry
whenToUse: When the user asks to ADD/schedule an event, campaign, or task on the marketing calendar (e.g. "add a Black Friday email on Nov 24"). Also when syncing events in from an integration.
binding: script
target: add-entry.ts
inputs: [title:string:required, startDate:string:required, endDate:string, startTime:string, endTime:string, allDay:boolean, tz:string, status:string, channel:string, kind:string, content:string, media:array, platform:string, permalink:string, error:string]
returns: json
---
Add (or update) an event on the marketing calendar.

1. Runs `scripts/add-entry.ts` with `{ title, startDate (yyyy-mm-dd), endDate?, startTime? (HH:mm), endTime? (HH:mm), allDay?, tz?, status?, channel?, kind?, content?, media?, platform? }`.
2. `startDate` stays the canonical date. Add `startTime`/`endTime` (24h `HH:mm`) for a timed event; omit them (or set `allDay:true`) for an all-day event. `tz` is the IANA zone the times are in (e.g. `America/New_York`).
3. Post composer: `content` is the post body, `media` the image/video URL(s) (array or comma/newline separated), `platform` the target provider to post to (`linkedin` | `facebook` | `youtube`). `status` is the lifecycle: `draft` | `scheduled` | `posting` | `posted` | `failed`. `channel` is the colour/legend category (NOT the post target).
4. Persists to `output/marketing-calendar/state/entries.json` — the user's own data, editable. Pass an existing `id` to update an event.
5. Returns `{ ok, entry }`. Refresh the Calendar to see it. This is how the AI schedules things on demand.
