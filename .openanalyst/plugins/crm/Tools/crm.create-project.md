---
name: crm.create_project
whenToUse: When the user wants a NEW CRM project/workspace (e.g. "start a CRM for Acme"). Seeds standard objects + default views and makes it active.
binding: script
target: create-project.ts
inputs: [name:string:required, icon:string, currency:string]
returns: json
---
Create + activate a new isolated project namespace. Seeds the 3 standard objects (company/person/opportunity), a default pipeline board, and company/people tables.
