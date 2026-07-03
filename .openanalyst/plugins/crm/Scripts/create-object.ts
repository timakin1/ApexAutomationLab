import { createObject } from "./crm-store.ts"
export default async (i: { label?: string; singular?: string; icon?: string; titleField?: string }) =>
  createObject(i ?? {})
