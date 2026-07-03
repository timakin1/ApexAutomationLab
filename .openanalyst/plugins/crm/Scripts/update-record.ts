import { updateRecord } from "./crm-store.ts"
export default async (i: { object?: string; id?: string; values?: string } & Record<string, unknown>) =>
  updateRecord(i ?? {})
