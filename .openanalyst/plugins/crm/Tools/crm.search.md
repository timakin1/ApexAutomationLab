---
name: crm.search
whenToUse: When the user searches across the whole CRM (command-menu / "find X"). Fuzzy across all objects + records in the active project.
binding: script
target: search.ts
inputs: [query:string:required]
returns: json
---
Global search; returns grouped { object, id, title, snippet }.
