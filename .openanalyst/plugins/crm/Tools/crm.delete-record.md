---
name: crm.delete_record
whenToUse: When deleting a record by id. Clears inbound relation references.
binding: script
target: delete-record.ts
inputs: [object:string:required, id:string:required]
returns: json
---
Delete a record and clear any inbound relation refs pointing at it.
