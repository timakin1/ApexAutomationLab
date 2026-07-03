import { listTasks } from "./crm-store.ts"
export default async (i: { status?: string; query?: string }) => listTasks(i ?? {})
