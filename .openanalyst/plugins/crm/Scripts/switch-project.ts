import { switchProject } from "./crm-store.ts"
export default async (i: { projectId?: string }) => switchProject(i?.projectId ?? "")
