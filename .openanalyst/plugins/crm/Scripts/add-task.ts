import { addTask } from "./crm-store.ts"
// Create a task/to-do, optionally attached to a record — Twenty-style.
export default async (i: Record<string, unknown>) => addTask(i ?? {})
