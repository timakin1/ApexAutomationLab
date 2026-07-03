---
name: crm.list_tasks
whenToUse: When the user opens the Tasks view or asks what is open/overdue/done (optionally filtered by status).
binding: script
target: list-tasks.ts
inputs: [status:string, query:string]
returns: json
---
List the tasks in the active CRM project.

1. Runs `scripts/list-tasks.ts` → `[{ id, title, status, dueAt, assignee, ... }]`.
2. Optional `status` filters to `todo` | `in_progress` | `done`; optional `query` fuzzy-matches the text.
