---
name: crm.remove_field
whenToUse: When removing a field/column (also strips its values from records). Cannot remove an object's title field.
binding: script
target: remove-field.ts
inputs: [object:string:required, key:string:required]
returns: json
---
Remove a field and strip its values from every existing record.
