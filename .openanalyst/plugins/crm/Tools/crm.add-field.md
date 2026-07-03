---
name: crm.add_field
whenToUse: When adding a custom field/column to an object (e.g. "add a Rating field", "add a Stage select New/Won/Lost", "add a Company relation"). Accepts a base type or a Twenty metaType.
binding: script
target: add-field.ts
inputs: [object:string:required, label:string:required, type:string, metaType:string, options:string, required:boolean, unique:boolean, formula:string, relationTo:string, currencyCode:string]
returns: json
---
Add a field. `type` is one of text|textarea|select|currency|date|number|boolean|relation, OR pass a richer `metaType` (EMAILS, PHONES, RATING, MULTI_SELECT, FORMULA, …) which is mapped down to a base render type. `options` is JSON or a "Label:value" CSV; `relationTo` names the target object; `formula` sets a computed read-only field.

For currency fields, `currencyCode` accepts a three-letter code such as USD, INR, or EUR.
