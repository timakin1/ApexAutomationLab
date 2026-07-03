---
name: crm.create_view
whenToUse: When building a saved view — table or KANBAN(board) grouped by a select field, with sort/filters/visible columns (e.g. "kanban of deals by stage", "table of companies by ARR").
binding: script
target: create-view.ts
inputs: [object:string:required, label:string:required, mode:string, groupBy:string, visibleFields:string, sort:string, filters:string, id:string]
returns: json
---
Create or replace (by id) a saved view. `mode` is table or board; `groupBy` is the kanban column field (defaults to the first select field for board mode).
