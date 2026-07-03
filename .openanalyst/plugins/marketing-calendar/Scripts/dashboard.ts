import { load, type Entry } from "./entries-store.ts"

// marketing.dashboard — the Dashboard data source. Buckets the user's own
// calendar entries into Today / next-7-days / Later, plus a few planning
// recommendations derived from the schedule. Returns a plain object (no `ok`
// wrapper) so the account view's repeat sections pick each array by `field`:
//   { today: [...], upcoming: [...], future: [...], recommendations: [...] }

function ymd(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}
function addDays(base: Date, n: number): Date {
  const x = new Date(base)
  x.setDate(x.getDate() + n)
  return x
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
function dateLabel(value: string): string {
  const [y, m, d] = value.split("-").map(Number)
  return y && m && d ? `${MONTHS[m - 1]} ${d}` : value
}
function relativeLabel(start: string, today: string): string {
  const a = new Date(`${start}T00:00:00`).getTime()
  const b = new Date(`${today}T00:00:00`).getTime()
  if (!Number.isFinite(a) || !Number.isFinite(b)) return dateLabel(start)
  const days = Math.round((a - b) / 86_400_000)
  if (days === 0) return "Today"
  if (days === 1) return `${dateLabel(start)} · Tomorrow`
  if (days < 0) return `${dateLabel(start)} · ${-days}d ago`
  return `${dateLabel(start)} · in ${days}d`
}

// An entry is "today" when today falls within its [startDate, endDate] window.
function spansToday(e: Entry, today: string): boolean {
  const start = e.startDate ?? ""
  const end = e.endDate || e.startDate || ""
  return Boolean(start) && start <= today && today <= end
}

type Row = { id: string; title: string; status: string; channel: string; startDate: string; when: string }

export default async function run(i = {}) {
  const entries = await load(i)
  const today = ymd(new Date())
  const weekEnd = ymd(addDays(new Date(), 7))
  const norm = (s?: string) => (s ?? "planned").toLowerCase().trim()

  const sorted = [...entries].sort((a, b) => (a.startDate ?? "").localeCompare(b.startDate ?? ""))
  const row = (e: Entry): Row => ({
    id: e.id,
    title: e.title || "Untitled",
    status: e.status ?? "planned",
    channel: e.channel ?? "",
    startDate: e.startDate ?? "",
    when: relativeLabel(e.startDate ?? today, today),
  })

  const todayRows = sorted.filter((e) => spansToday(e, today)).map(row)
  const upcoming = sorted.filter((e) => (e.startDate ?? "") > today && (e.startDate ?? "") <= weekEnd).map(row)
  const future = sorted.filter((e) => (e.startDate ?? "") > weekEnd).map(row)

  // Planning recommendations — lightweight nudges read off the current schedule.
  const recommendations: { id: string; title: string; status: string }[] = []
  if (entries.length === 0) {
    recommendations.push({
      id: "rec-empty",
      title: "Plan your first campaign — ask OpenAnalyst in chat to add an entry, or use the Tools tab.",
      status: "Start",
    })
  } else {
    if (todayRows.length === 0 && upcoming.length === 0) {
      recommendations.push({
        id: "rec-quiet-week",
        title: "Nothing is scheduled for the next 7 days — add a campaign to keep momentum.",
        status: "Gap",
      })
    }
    const noChannel = entries.filter((e) => !e.channel).length
    if (noChannel > 0) {
      recommendations.push({
        id: "rec-channel",
        title: `${noChannel} ${noChannel === 1 ? "entry has" : "entries have"} no channel set — assign one to plan distribution.`,
        status: "Tidy up",
      })
    }
    const stalePlanned = entries.filter((e) => norm(e.status) === "planned" && (e.startDate ?? "") < today).length
    if (stalePlanned > 0) {
      recommendations.push({
        id: "rec-stale",
        title: `${stalePlanned} past ${stalePlanned === 1 ? "entry is" : "entries are"} still marked "planned" — publish or reschedule ${stalePlanned === 1 ? "it" : "them"}.`,
        status: "Review",
      })
    }
    if (todayRows.length > 0 && upcoming.length === 0 && future.length === 0) {
      recommendations.push({
        id: "rec-plan-ahead",
        title: "Plan ahead — nothing is scheduled beyond today.",
        status: "Plan",
      })
    }
  }

  return { today: todayRows, upcoming, future, recommendations }
}
