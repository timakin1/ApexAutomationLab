---
name: crm.complete_task
whenToUse: When the user marks a task done (e.g. "mark the Ava follow-up complete").
binding: script
target: complete-task.ts
inputs: [id:string:required]
returns: json
---
Mark a task as done.

1. Runs `scripts/complete-task.ts` with `{ id }` → sets the task's `status` to `done`.
2. Returns `{ ok, record }`; the Tasks board moves it to the Done column.
