import { createProject } from "./crm-store.ts"
// Seeds company/person/opportunity + default board + table views, makes it active.
export default async (i: { name?: string; icon?: string; currency?: string }) => createProject(i ?? {})
