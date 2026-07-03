import { addRecord } from "./crm-store.ts"
// values may be a JSON string OR named field inputs; enforces required + unique,
// creates related rows (e.g. company) on the fly.
export default async (i: { object?: string; values?: string } & Record<string, unknown>) => addRecord(i ?? {})
