---
name: crm.get_record
whenToUse: When opening a record detail (related panels + timeline). Native-feature detailTool.
binding: script
target: get-record.ts
inputs: [object:string, id:string:required]
returns: json
---
Get one record with reverse-lookup related records + its timeline.
