import { importContacts } from "./crm-store.ts"
export default async (i: { data?: string }) => importContacts(i ?? {})
