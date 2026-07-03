import { getContact } from "./crm-store.ts"
export default async (i: { id?: string }) => getContact(String(i?.id ?? ""))
