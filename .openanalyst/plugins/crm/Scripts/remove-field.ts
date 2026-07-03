import { removeField } from "./crm-store.ts"
export default async (i: { object?: string; key?: string }) => removeField(i ?? {})
