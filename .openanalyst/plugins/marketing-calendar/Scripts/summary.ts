import { load } from "./entries-store.ts"

// marketing.summary — headline counts for the Dashboard KPIs. Computed locally
// from output/marketing-calendar/state/entries.json (no API route), so the Overview always reflects the
// user's own schedule. Returns a plain object (no `ok` wrapper) so the account
// view binds fields directly: { planned, inProgress, published, thisMonth, total }.

function ymd(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}

const PLANNED = ["planned", "draft", "scheduled", "idea"]
const ACTIVE = ["in-progress", "in progress", "active", "live", "sending", "running"]
const DONE = ["published", "sent", "done", "complete", "completed", "shipped"]

export default async function run(i = {}) {
  const entries = await load(i)
  const norm = (s?: string) => (s ?? "planned").toLowerCase().trim()
  const month = ymd(new Date()).slice(0, 7)
  return {
    planned: entries.filter((e) => PLANNED.includes(norm(e.status))).length,
    inProgress: entries.filter((e) => ACTIVE.includes(norm(e.status))).length,
    published: entries.filter((e) => DONE.includes(norm(e.status))).length,
    thisMonth: entries.filter((e) => (e.startDate ?? "").slice(0, 7) === month).length,
    total: entries.length,
  }
}
