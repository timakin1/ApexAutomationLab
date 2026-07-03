import { createView } from "./crm-store.ts"
// mode table|board; groupBy (kanban column field); visibleFields/sort/filters
// parsed from JSON or CSV. Creates or replaces (by id) a saved view.
export default async (i: Record<string, unknown>) => createView(i ?? {})
