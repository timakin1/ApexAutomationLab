import { search } from "./crm-store.ts"
// Fuzzy across all active objects + records in the active project; grouped.
export default async (i: { query?: string }) => search(i?.query ?? "")
