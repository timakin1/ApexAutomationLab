import { logActivity } from "./crm-store.ts"
// Append a free-form activity entry (logged call/email/meeting) to a record's timeline.
export default async (i: Record<string, unknown>) => logActivity(i ?? {})
