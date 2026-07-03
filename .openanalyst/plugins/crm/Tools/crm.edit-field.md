---
name: crm.edit_field
whenToUse: When renaming a field (label OR key), changing its render type, options, order, required, or default, or editing a formula. To edit pipeline STAGES (select options) prefer crm.manage_stages, which migrates records and won't drop the other stages.
binding: script
target: edit-field.ts
inputs: [object:string:required, key:string:required, label:string, newKey:string, type:string, metaType:string, options:string, required:boolean, order:number, default:string, formula:string, currencyCode:string]
returns: json
---
Edit a field definition in place. `label` renames the display label; `newKey` renames the field key and migrates every record's value (and the title-field reference). `type`/`metaType` change the render type and re-coerce existing values (e.g. text → select). `options` replaces the whole select option list — for stage pipelines use crm.manage_stages instead. Reordering uses `order`.

For currency fields, `currencyCode` updates the displayed currency, for example INR or EUR.
