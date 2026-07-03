---
name: crm.set_filter
whenToUse: When updating a view's filters/sort (e.g. "deals over 10k", "sort companies by name desc"). AND/OR groups, per-type operators.
binding: script
target: set-filter.ts
inputs: [viewId:string:required, filters:string, sort:string]
returns: json
---
Update an existing view's typed AND/OR filters and/or sort in place. `filters` is a JSON tree { op, conditions:[{field,operator,value}] }; `sort` is JSON or "field:dir" CSV.
