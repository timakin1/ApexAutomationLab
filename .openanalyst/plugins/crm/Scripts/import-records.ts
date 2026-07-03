import { importRecords } from "./crm-store.ts"
// CSV (header → field mapping) or JSON array → target object; type coercion,
// related-object creation, duplicate detection on a unique/dedupeOn field.
export default async (i: { object?: string; data?: string; mapping?: string; dedupeOn?: string }) =>
  importRecords(i ?? {})
