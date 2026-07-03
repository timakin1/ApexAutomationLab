---
name: crm.create_object
whenToUse: When the user wants a new CUSTOM object (e.g. "add a Properties object"). Records are addable immediately.
binding: script
target: create-object.ts
inputs: [label:string:required, singular:string:required, icon:string, titleField:string]
returns: json
---
Create a user-defined object with a seeded title field and a default table view.
