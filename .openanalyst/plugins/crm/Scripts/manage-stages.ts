import { manageStages } from "./crm-store.ts"

// Add/rename/remove/reorder pipeline stages (select options) + set won/lost,
// migrating records — the safe alternative to edit_field replacing all options.
export default async (i: Record<string, unknown>) => manageStages(i ?? {})
