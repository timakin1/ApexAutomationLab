import { setFilter } from "./crm-store.ts"
export default async (i: { viewId?: string; filters?: string; sort?: string }) => setFilter(i ?? {})
