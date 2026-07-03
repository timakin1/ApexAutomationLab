import { listRecords } from "./crm-store.ts"
// Joins relations, computes formulas, applies a saved view OR inline
// filters/sort/query; returns renderer-shaped rows { object, id, title, ... }.
export default async (i: { object?: string; viewId?: string; query?: string; filters?: string; sort?: string }) =>
  listRecords(i ?? {})
