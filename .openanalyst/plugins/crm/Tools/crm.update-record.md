---
name: crm.update_record
whenToUse: When changing a record's fields by id (e.g. move a deal's stage — same as a kanban drag, "mark op_1 as Won").
binding: script
target: update-record.ts
inputs: [object:string:required, id:string:required, values:string]
returns: json
---
Patch a record. `values` is a JSON object of the fields to change.
