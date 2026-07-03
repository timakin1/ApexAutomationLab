---
name: crm.add_note
whenToUse: When the user wants to add a note to the CRM and (optionally) attach it to a company, person, or opportunity (e.g. "note that Acme wants a Q3 demo").
binding: script
target: add-note.ts
inputs: [title:string:required, body:string, author:string, companyId:string, personId:string, opportunityId:string]
returns: json
---
Create a Note in the active CRM project (Twenty-style).

1. Runs `scripts/add-note.ts` with `{ title, body, author, companyId?, personId?, opportunityId? }`.
2. Attach it to a record by passing that record's id (or a company NAME via `company`); it shows on that record's detail timeline.
3. Returns `{ ok, record }`; the Notes view and the attached record's detail page pick it up.
