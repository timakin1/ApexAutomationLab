---
name: crm.switch_project
whenToUse: When the user switches the active CRM project/workspace. All other tools then scope to it.
binding: script
target: switch-project.ts
inputs: [projectId:string:required]
returns: json
---
Set activeProjectId. Every read/write tool scopes to the active project.
