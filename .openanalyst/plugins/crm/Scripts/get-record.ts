import { getRecord } from "./crm-store.ts"
export default async (i: { object?: string; id?: string }) => getRecord(i ?? {})
