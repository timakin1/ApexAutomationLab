---
name: crm.add_task
whenToUse: When the user wants to create a task / follow-up / to-do, optionally attached to a record and assigned with a due date (e.g. "task: follow up with Ava next Tuesday").
binding: script
target: add-task.ts
inputs: [title:string:required, status:string, dueAt:string, assignee:string, body:string, companyId:string, personId:string, opportunityId:string]
returns: json
---
Create a Task in the active CRM project (Twenty-style).

1. Runs `scripts/add-task.ts` with `{ title, status?, dueAt?, assignee?, body?, companyId?, personId?, opportunityId? }`.
2. `status` is one of `todo` (default), `in_progress`, `done`. `dueAt` is an ISO date/time.
3. Attach to a record by id so it appears on that record's detail page; returns `{ ok, record }`.
