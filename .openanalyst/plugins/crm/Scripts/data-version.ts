import { dataVersion } from "./crm-store.ts"

// A cheap change token the plugin-app host polls to drive live UI refresh.
export default async () => ({ version: await dataVersion() })
