import { load, save, type Entry } from "./entries-store.ts"

// Idempotent import of an EXTERNAL calendar event (e.g. Google Calendar via
// Composio). Dedupes on `googleEventId` first, then on `id`, so re-running a
// "get my Google events" sync never creates duplicates — it updates in place.
export default async function run(
  i: Partial<Entry> & { googleEventId?: string; date?: string },
) {
  const startDate = (i.startDate ?? i.date ?? "").toString()
  if (!startDate) return { ok: false, error: "startDate (yyyy-mm-dd) is required." }
  const googleEventId = i.googleEventId?.toString() || undefined

  const current = await load(i)
  // Match an existing row by external id first, then by local id.
  const existing =
    (googleEventId && current.find((e) => e.googleEventId === googleEventId)) ||
    (i.id && current.find((e) => e.id === i.id)) ||
    undefined

  const id =
    existing?.id ??
    i.id ??
    `g_${Math.abs(
      [...(googleEventId ?? "") + startDate + (i.title ?? "")].reduce(
        (a, c) => a + c.charCodeAt(0),
        Math.floor(performance.now()),
      ),
    ).toString(36)}`

  const entry: Entry = {
    id,
    title: i.title ?? existing?.title ?? "Untitled",
    startDate,
    endDate: i.endDate ?? existing?.endDate,
    status: i.status ?? existing?.status ?? "planned",
    channel: i.channel ?? existing?.channel ?? "google-calendar",
    kind: i.kind ?? existing?.kind ?? "event",
    googleEventId: googleEventId ?? existing?.googleEventId,
  }

  const next = current.filter((e) => e.id !== id).concat(entry)
  await save(next, i)
  return { ok: true, entry, created: !existing }
}
