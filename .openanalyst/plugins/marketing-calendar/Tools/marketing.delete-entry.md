---
name: marketing.delete_entry
whenToUse: When the user asks to REMOVE/cancel an event from the marketing calendar.
binding: script
target: delete-entry.ts
inputs: [id:string:required]
returns: json
---
Delete an event from the marketing calendar.

1. Runs `scripts/delete-entry.ts` with `{ id }`.
2. Removes it from `output/marketing-calendar/state/entries.json`. Returns `{ ok, removed }`.
