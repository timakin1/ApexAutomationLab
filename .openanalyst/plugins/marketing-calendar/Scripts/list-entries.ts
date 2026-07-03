import { load } from "./entries-store.ts"
// The user's / AI's own events (no mock seed) — manage them via add/delete-entry.
export default async (i = {}) => load(i)
