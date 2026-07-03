---
name: crm.import_records
whenToUse: When importing records in bulk into any object — CSV (header → field mapping) or JSON array; coerces types, creates related rows, dedupes on unique fields.
binding: script
target: import-records.ts
inputs: [object:string:required, data:string:required, mapping:string, dedupeOn:string]
returns: json
---
Generic importer (replaces the people-only import_contacts). `mapping` is optional JSON of column → field key; `dedupeOn` is a field key to skip duplicates on.
