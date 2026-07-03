---
name: crm.log_activity
whenToUse: When the user wants to log an activity on a record — a logged call, email, meeting, or any event (e.g. "log that I called Ava and she's interested").
binding: script
target: log-activity.ts
inputs: [object:string:required, id:string:required, note:string:required, kind:string]
returns: json
---
Append a free-form activity entry to a record's timeline.

1. Runs `scripts/log-activity.ts` with `{ object, id, note, kind? }` (e.g. object "person", the record id, the note text, kind "call"|"email"|"meeting"|"activity.logged").
2. The entry shows on that record's detail-page activity feed (newest first). Returns `{ ok, logged }`.
