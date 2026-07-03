import { addContact } from "./crm-store.ts"
export default async (i: { name?: string; email?: string; jobTitle?: string; company?: string }) => addContact(i ?? {})
