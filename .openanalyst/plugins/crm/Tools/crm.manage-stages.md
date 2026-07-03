---
name: crm.manage_stages
whenToUse: Add, rename, remove, reorder, or mark won/lost PIPELINE STAGES (the options of a select field such as the opportunity "stage" or a task "status") WITHOUT wiping the others — renames and removes migrate existing records. Prefer this over crm.edit_field(options=…) for stage edits. Examples: "add a Negotiation stage before Customer", "rename Customer to Won", "remove Lost and move those deals to New", "mark customer and won as the won stages".
binding: script
target: manage-stages.ts
inputs: [object:string, field:string, action:string, value:string, newValue:string, label:string, before:string, order:string, won:string, lost:string, reassignTo:string]
returns: json
---
Manage the select options of a stage/pipeline field. Defaults: object "opportunity", field "stage" (or the object's first select field). action is one of:
- add — append a stage { label, value? }; optional `before` value to insert ahead of it.
- rename — `value` + `newValue` and/or `label`; renaming the value migrates every record on that stage.
- remove — delete `value`; records on it move to `reassignTo` if given, else are cleared.
- reorder — `order` = the full ordered list of stage values (Kanban column order).
- set_terminal — `won` / `lost` = value lists that drive the dashboard's won/open/pipeline metrics.
Returns the updated stages plus the field's wonValues/lostValues.
