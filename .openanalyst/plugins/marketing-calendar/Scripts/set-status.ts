import { load, save } from "./entries-store.ts"

// marketing.set_status — move a calendar post along its lifecycle in place, by id.
// Used by the post-to-social skill / Social Post Operator: set "posting" before the
// publish attempt, then "posted" (with the permalink) or "failed" (with the reason).
// Only the fields passed are touched; everything else on the entry is preserved.
export default async function run(i: { id?: string; status?: string; permalink?: string; error?: string } = {}) {
  const id = String(i.id ?? "")
  if (!id) return { ok: false, error: "id is required." }
  const entries = await load(i)
  const idx = entries.findIndex((e) => e.id === id)
  if (idx < 0) return { ok: false, error: "Entry not found." }
  const entry = entries[idx]
  if (typeof i.status === "string" && i.status.trim()) entry.status = i.status.trim()
  // Empty string clears; undefined leaves the field as-is.
  if (typeof i.permalink === "string") entry.permalink = i.permalink.trim() || undefined
  if (typeof i.error === "string") entry.error = i.error.trim() || undefined
  // A clean "posted" wins: drop any stale error once it actually goes live.
  if (entry.status === "posted") entry.error = undefined
  entries[idx] = entry
  await save(entries, i)
  return { ok: true, entry }
}
