---
name: marketing.list_entries
whenToUse: When the user opens the Calendar view or asks what is scheduled. Lists every calendar event (campaigns + scheduled jobs) with its window, channel, and status.
binding: script
target: list-entries.ts
inputs: [from:string, to:string, status:string]
returns: json
---
List the events on the marketing calendar.

1. Runs `scripts/list-entries.ts`, which returns events with
   `{ id, title, startDate, endDate?, status, channel, kind }`.
2. The Calendar feature renders these as color cards in month/week/day views
   (one color per `kind`/`status`/`channel`).
3. The data is local to the active project (`output/marketing-calendar/state/entries.json` + seed), so it travels in
   the project output folder — portable with the project workspace.
