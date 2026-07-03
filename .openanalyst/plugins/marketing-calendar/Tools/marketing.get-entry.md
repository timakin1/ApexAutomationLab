---
name: marketing.get_entry
whenToUse: When the user opens a single calendar entry's detail page from the Calendar view.
binding: script
target: get-entry.ts
inputs: [id:string:required]
returns: json
---
Fetch one calendar entry's detail.

1. Runs `scripts/get-entry.ts`, which finds the entry by `id` in the local
   `output/marketing-calendar/state/entries.json`.
2. Returns the entry with its `title, status, channel, kind, startDate, endDate`
   plus a humanized `window` label.
3. The Calendar feature calls this as its `detailTool` to fill the detail page.
