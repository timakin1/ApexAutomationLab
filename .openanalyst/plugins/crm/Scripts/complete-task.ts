import { completeTask } from "./crm-store.ts"
export default async (i: { id?: string }) => completeTask(i ?? {})
