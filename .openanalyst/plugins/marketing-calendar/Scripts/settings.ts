import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

// Plugin OUTPUTS live in {project}/output/<id>/ (mirrors the engine's pluginOutputDir).
// The engine injects `outputDir` into the script input; we persist there so reads +
// writes always resolve to the plugin's project-scoped data dir. Fall back to the
// import.meta.url-derived path only when no outputDir was supplied (e.g. a unit test).
function pluginOutputDir(folderDir: string): string {
  const marker = `${path.sep}.openanalyst${path.sep}plugins${path.sep}`
  const i = folderDir.indexOf(marker)
  if (i < 0) return folderDir
  return path.join(folderDir.slice(0, i), "output", path.basename(folderDir))
}

// Marketing Calendar user PREFERENCES, persisted in the plugin's own
// state/settings.json so the UI and the agent share ONE source. The chat reads
// these to decide HOW to plan (e.g. which channels are active, whether the user
// wants it to auto-fill the calendar). op: get | set.
//
// preferences:
//   activeChannels : string[]  — channels the user plans across
//   autoPlan       : boolean   — may the chat draft & fill the calendar
//   reminders      : boolean   — wants a heads-up before a scheduled item
//   defaultChannel : string    — the channel new campaigns default to
type Prefs = {
  activeChannels: string[]
  autoPlan: boolean
  reminders: boolean
  defaultChannel: string
}
const DEFAULTS: Prefs = {
  activeChannels: ["email", "instagram", "x", "linkedin"],
  autoPlan: true,
  reminders: false,
  defaultChannel: "email",
}

type StoreCtx = { outputDir?: unknown } | undefined
function baseDir(ctx: StoreCtx): string {
  const dir = ctx?.outputDir
  if (typeof dir === "string" && dir.trim()) return dir
  return pluginOutputDir(path.dirname(path.dirname(fileURLToPath(import.meta.url))))
}
function file(ctx: StoreCtx): string {
  return path.join(baseDir(ctx), "state", "settings.json")
}
async function load(ctx?: StoreCtx): Promise<Prefs> {
  try {
    const r = JSON.parse(await readFile(file(ctx), "utf8"))
    return { ...DEFAULTS, ...(r && typeof r === "object" ? r : {}) }
  } catch {
    return { ...DEFAULTS }
  }
}
async function save(prefs: Prefs, ctx?: StoreCtx): Promise<void> {
  const f = file(ctx)
  await mkdir(path.dirname(f), { recursive: true })
  await writeFile(f, JSON.stringify(prefs, null, 2), "utf8")
}

export default async function run(
  i: { op?: string; activeChannels?: string[]; autoPlan?: boolean; reminders?: boolean; defaultChannel?: string; outputDir?: unknown } = {},
) {
  const op = String(i.op ?? "get").toLowerCase()
  const current = await load(i)
  if (op === "set") {
    const next: Prefs = {
      activeChannels: Array.isArray(i.activeChannels)
        ? [...new Set(i.activeChannels.map((c) => String(c).trim()).filter(Boolean))]
        : current.activeChannels,
      autoPlan: typeof i.autoPlan === "boolean" ? i.autoPlan : current.autoPlan,
      reminders: typeof i.reminders === "boolean" ? i.reminders : current.reminders,
      defaultChannel:
        typeof i.defaultChannel === "string" && i.defaultChannel.trim() ? i.defaultChannel.trim() : current.defaultChannel,
    }
    await save(next, i)
    return { ok: true, settings: next, saved: true }
  }
  return { ok: true, settings: current }
}
