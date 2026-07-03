import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
export type Entry = {
  id: string
  title: string
  startDate: string // yyyy-mm-dd — canonical date (kept for dashboard/summary/campaigns)
  endDate?: string // yyyy-mm-dd
  // Time-of-day (HH:mm, 24h). Absent ⇒ all-day. startDate stays the source of truth
  // for the date; these add the clock so the calendar can place + drag timed events.
  startTime?: string
  endTime?: string
  allDay?: boolean // true (or no startTime) ⇒ all-day event
  tz?: string // IANA zone the times are authored in (e.g. "America/New_York")
  status?: string // lifecycle: draft | scheduled | posting | posted | failed (or legacy planned/published)
  channel?: string // legend / colour category (Email, Social, …) — NOT the post target
  kind?: string
  // Post composer (P2): the social-post payload + its target platform. Absent ⇒
  // a plain calendar entry (no post attached).
  content?: string // the post body / caption
  media?: string[] // image / video URLs or asset paths attached to the post
  platform?: string // target provider to post to: "linkedin" | "facebook" | "youtube" | …
  permalink?: string // URL of the published post (set when status → posted)
  error?: string // failure reason (set when status → failed)
  googleEventId?: string
}

// WHERE the calendar's events live. The engine injects `outputDir` into EVERY plugin
// script's input — the plugin's canonical, project-scoped data directory
// ({project}/output/marketing-calendar). We persist events under THAT so reads +
// writes always resolve to the same place, the data lives in the plugin's managed
// output dir (findable + durable), and Google-Calendar sync (upsert-external) lands
// in the same store. Every store call therefore passes the script's input as `ctx`.
//
// import.meta.url is NOT reliable here: under the bundled desktop engine, plugin
// scripts are transpiled to a temp location before import, so the URL-derived path
// points at an ephemeral dir (writes "succeed" but vanish). Only fall back to it when
// no outputDir was supplied (e.g. a direct unit test).
type StoreCtx = { outputDir?: unknown; [key: string]: unknown } | undefined
function legacyDir(): string {
  const folder = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
  const marker = `${path.sep}.openanalyst${path.sep}plugins${path.sep}`
  const i = folder.indexOf(marker)
  if (i < 0) return folder
  return path.join(folder.slice(0, i), "output", path.basename(folder))
}
function baseDir(ctx: StoreCtx): string {
  const dir = ctx?.outputDir
  return typeof dir === "string" && dir.trim() ? dir : legacyDir()
}
function file(ctx: StoreCtx): string {
  return path.join(baseDir(ctx), "state", "entries.json")
}
export async function load(ctx?: StoreCtx): Promise<Entry[]> {
  try { const r = JSON.parse(await readFile(file(ctx), "utf8")); return Array.isArray(r?.entries) ? r.entries : [] } catch { return [] }
}
export async function save(entries: Entry[], ctx?: StoreCtx): Promise<void> {
  const f = file(ctx); await mkdir(path.dirname(f), { recursive: true }); await writeFile(f, JSON.stringify({ entries }, null, 2), "utf8")
}
