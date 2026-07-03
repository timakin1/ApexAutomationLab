import { addNote } from "./crm-store.ts"
// Attach a note to a record (company/person/opportunity) — Twenty-style.
export default async (i: Record<string, unknown>) => addNote(i ?? {})
