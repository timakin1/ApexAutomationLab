---
name: crm.list_records
whenToUse: When the user opens an object's view or asks for its records. Applies a saved view OR inline filters/sort/query; joins relations + computes formulas.
binding: script
target: list-records.ts
inputs: [object:string, viewId:string, query:string, filters:string, sort:string]
returns: json
---
List an object's records as renderer-shaped rows ({ object, id, title, ... }). Also the native-feature listTool (pin `object` via a per-feature wrapper such as list-contacts.ts / list-opportunities.ts).
