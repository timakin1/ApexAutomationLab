---
name: crm.set_object_active
whenToUse: When activating/deactivating an object (data preserved) or making it the active object for the table/kanban surface.
binding: script
target: set-object-active.ts
inputs: [object:string:required, active:boolean, makeActive:boolean]
returns: json
---
Toggle an object's active flag (Twenty parity — deactivating preserves data) or focus it as the active object via makeActive:true.
