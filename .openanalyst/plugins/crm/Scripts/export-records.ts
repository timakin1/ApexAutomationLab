import { exportRecords } from "./crm-store.ts"
export default async (i: { object?: string; viewId?: string; format?: string }) => exportRecords(i ?? {})
