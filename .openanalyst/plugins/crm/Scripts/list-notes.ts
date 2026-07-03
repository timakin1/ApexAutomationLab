import { listNotes } from "./crm-store.ts"
export default async (i: { query?: string }) => listNotes(i ?? {})
