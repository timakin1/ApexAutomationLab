import { setObjectActive } from "./crm-store.ts"
export default async (i: { object?: string; active?: boolean; makeActive?: boolean }) => setObjectActive(i ?? {})
