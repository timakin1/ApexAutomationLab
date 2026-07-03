---
name: crm.get_contact
whenToUse: When the user opens a single person's detail page from the Contacts view.
binding: script
target: get-contact.ts
inputs: [id:string:required]
returns: json
---
Fetch one contact's detail (local, portable).

1. Runs `scripts/get-contact.ts` with `{ id }` → the person with company, emails, linked opportunities, and notes.
2. The Contacts feature calls this as its `detailTool` to fill the detail page.
