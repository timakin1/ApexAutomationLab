---
name: crm.export_records
whenToUse: Legacy file-helper fallback for exporting a CRM object or filtered view to CSV/JSON.
binding: script
target: export-records.ts
inputs: [object:string:required, viewId:string, format:string]
returns: json
---

Export records from the legacy file store. For live OA-03 CRM exports, read `crm.view` and export the returned rows with core file/script tools or a dedicated visible export tool.
