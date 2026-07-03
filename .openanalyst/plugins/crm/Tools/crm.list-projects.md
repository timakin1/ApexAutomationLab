---
name: crm.list_projects
whenToUse: When the user opens the account panel or asks which CRM projects/workspaces exist. Lists ALL projects; flags the active one.
binding: script
target: list-projects.ts
inputs: []
returns: json
---
List every CRM project (Twenty-style workspace) with id/name/icon/currency/createdAt and which is active. Feeds the account project switcher; an Open action → crm.switch_project.
