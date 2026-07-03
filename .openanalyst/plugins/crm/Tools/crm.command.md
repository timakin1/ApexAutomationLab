---
name: crm.command
whenToUse: The CRUD dispatcher the crm block submits to (record.create/bulk_create/update/delete, view.save, field.update). The AI can call it directly too.
binding: script
target: command.ts
inputs: [command:string:required, object:string, id:string, payload:string]
returns: json
---
Implements the renderer's exact submit vocabulary. `payload` is a JSON STRING (it is JSON.parse-d). Drag-drop, inline create, inline edit, and delete all route here.
