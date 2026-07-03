import { load, save, type Entry } from "./entries-store.ts"
const t = (v: unknown) => (typeof v === "string" && /^\d{1,2}:\d{2}$/.test(v) ? v : undefined)
// Media may arrive as an array, or as a comma / newline separated string.
const toMedia = (v: unknown): string[] | undefined => {
  const arr = Array.isArray(v) ? v : typeof v === "string" ? v.split(/[\n,]/) : []
  const out = arr.map((s) => String(s).trim()).filter(Boolean)
  return out.length ? out : undefined
}
export default async function run(i: Partial<Entry> & { date?: string }) {
  const startDate = (i.startDate ?? i.date ?? "").toString()
  if (!startDate) return { ok: false, error: "startDate (yyyy-mm-dd) is required." }
  const id = i.id ?? `e_${Math.abs([...startDate + (i.title ?? "")].reduce((a, c) => a + c.charCodeAt(0), Math.floor(performance.now()))).toString(36)}`
  const startTime = t(i.startTime)
  const endTime = t(i.endTime)
  // All-day unless an explicit flag says otherwise, or a start time was given.
  const allDay = typeof i.allDay === "boolean" ? i.allDay : !startTime
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined)
  const entry: Entry = {
    id,
    title: i.title ?? "Untitled",
    startDate,
    endDate: i.endDate,
    startTime: allDay ? undefined : startTime,
    endTime: allDay ? undefined : endTime,
    allDay,
    tz: typeof i.tz === "string" && i.tz ? i.tz : undefined,
    status: i.status ?? "planned",
    channel: i.channel,
    kind: i.kind ?? "campaign",
    content: str(i.content),
    media: toMedia(i.media),
    platform: str(i.platform),
    permalink: str(i.permalink),
    error: str(i.error),
  }
  const next = (await load(i)).filter((e) => e.id !== id).concat(entry)
  await save(next, i)
  return { ok: true, entry }
}
