---
name: crm.list_notes
whenToUse: When the user opens the Notes view or asks what notes exist (optionally filtered by a search query).
binding: script
target: list-notes.ts
inputs: [query:string]
returns: json
---
List the notes in the active CRM project.

1. Runs `scripts/list-notes.ts` → `[{ id, title, body, author, companyId__title?, personId__title?, ... }]`.
2. Optional `query` does a fuzzy match across the note's text fields.
