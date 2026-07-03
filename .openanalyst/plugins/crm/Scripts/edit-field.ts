import { editField } from "./crm-store.ts"
export default async (i: Record<string, unknown>) => editField(i ?? {})
