---
name: crm.render_block
whenToUse: Internal — feeds the rich CRM table/kanban surface. Returns a full PluginCrmBlock for the active project's active object/view.
binding: script
target: render-block.ts
inputs: [object:string, viewId:string]
returns: json
---
Assemble the crm block (objects/base-typed fields, activeObject, views table|board, rows with object/id/title/stage + joined relations + computed formulas, stages from the active object's groupBy options, submitToolName crm.command).
