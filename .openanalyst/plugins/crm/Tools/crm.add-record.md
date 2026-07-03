---
name: crm.add_record
whenToUse: When adding a record to any object (e.g. "add a deal Acme Renewal 50k stage New"). Creates related rows on the fly; enforces required + unique.
binding: script
target: add-record.ts
inputs: [object:string:required, values:string]
returns: json
---
Create a record. `values` is a JSON object of field key → value (or pass named field inputs). A `company` name auto-creates/links the company.
