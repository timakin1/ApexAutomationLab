import { deleteRecord } from "./crm-store.ts"
// Clears inbound relation refs (referential integrity).
export default async (i: { object?: string; id?: string }) => deleteRecord(i ?? {})
