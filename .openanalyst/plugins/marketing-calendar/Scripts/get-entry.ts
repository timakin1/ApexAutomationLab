import { load } from "./entries-store.ts"

// marketing.get_entry — detail tool for the Calendar grid. Returns one entry by
// id straight from output/marketing-calendar/state/entries.json (no API route). Plain object (no
// `ok` wrapper) so the detail view binds its fields directly.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
function dateLabel(value?: string): string {
  if (!value) return ""
  const [y, m, d] = value.split("-").map(Number)
  return y && m && d ? `${MONTHS[m - 1]} ${d}, ${y}` : value
}

export default async function run(i: { id?: string; itemId?: string; entryId?: string } = {}) {
  const id = String(i.id ?? i.itemId ?? i.entryId ?? "")
  const entry = (await load(i)).find((e) => e.id === id)
  if (!entry) return { ok: false, error: "Entry not found." }
  const window = entry.endDate && entry.endDate !== entry.startDate
    ? `${dateLabel(entry.startDate)} → ${dateLabel(entry.endDate)}`
    : dateLabel(entry.startDate)
  return {
    id: entry.id,
    title: entry.title,
    status: entry.status ?? "planned",
    channel: entry.channel ?? "",
    kind: entry.kind ?? "campaign",
    startDate: entry.startDate,
    endDate: entry.endDate ?? "",
    startTime: entry.startTime ?? "",
    endTime: entry.endTime ?? "",
    allDay: entry.allDay ?? !entry.startTime,
    tz: entry.tz ?? "",
    window,
    // Post payload — so the post-to-social skill can fetch what to publish by id.
    platform: entry.platform ?? "",
    content: entry.content ?? "",
    media: entry.media ?? [],
    permalink: entry.permalink ?? "",
    error: entry.error ?? "",
  }
}
