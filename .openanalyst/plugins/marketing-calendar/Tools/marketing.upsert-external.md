---
name: marketing.upsert_external
whenToUse: When importing or linking events from an external calendar into the local marketing calendar. Use this instead of marketing.add_entry for external events so re-syncing never duplicates.
binding: script
target: upsert-external.ts
inputs: [source:string, externalId:string, title:string, startDate:string, endDate:string, channel:string, status:string, url:string, metadata:object]
returns: json
---

Upsert one externally sourced calendar item into Marketing Calendar local state.

- The external provider read happens outside this tool through visible runtime provider tools.
- This tool owns the local normalized copy and dedupes by source/external id.
- Use it to back-fill provider ids or links onto local entries when a sync creates or links an event.
