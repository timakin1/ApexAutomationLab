import { load, type Entry } from "./entries-store.ts"

// marketing.list_due — the scheduled posts that are NOW due to publish: status
// "scheduled" and their date/time has passed. The Calendar's due banner calls this,
// the publish-due flow loops over it, and it's safe to run on a recurring schedule
// as a heartbeat (no inputs, read-only).
function dueAtMs(e: Entry): number {
  const [y, m, d] = (e.startDate ?? "").split("-").map(Number)
  if (!y || !m || !d) return Number.POSITIVE_INFINITY
  let hh = 0
  let mm = 0
  if (!e.allDay && e.startTime && /^\d{1,2}:\d{2}$/.test(e.startTime)) {
    ;[hh, mm] = e.startTime.split(":").map(Number)
  }
  return new Date(y, m - 1, d, hh, mm).getTime()
}

export default async function run(i = {}) {
  const now = Date.now()
  const due = (await load(i))
    .filter((e) => (e.status ?? "").toLowerCase() === "scheduled" && dueAtMs(e) <= now)
    .sort((a, b) => dueAtMs(a) - dueAtMs(b))
    .map((e) => ({
      id: e.id,
      title: e.title,
      platform: e.platform ?? "",
      startDate: e.startDate,
      startTime: e.startTime ?? "",
      channel: e.channel ?? "",
    }))
  return { ok: true, count: due.length, due }
}
