import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

// User-defined calendar LEGENDS (categories events color-code by), stored in the
// plugin's project-scoped output dir (state/legends.json) so they persist + the AI
// and the UI share one source. The engine injects `outputDir` into the script input;
// we store there (NOT an import.meta.url path, which is ephemeral under the bundled
// engine). op: list | add | remove.
export type Legend = { name: string; color: string }
type StoreCtx = { outputDir?: unknown } | undefined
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
  return path.join(baseDir(ctx), "state", "legends.json")
}
async function load(ctx?: StoreCtx): Promise<Legend[]> {
  try {
    const r = JSON.parse(await readFile(file(ctx), "utf8"))
    return Array.isArray(r) ? r : Array.isArray(r?.legends) ? r.legends : []
  } catch {
    return []
  }
}
async function save(legends: Legend[], ctx?: StoreCtx): Promise<void> {
  const f = file(ctx)
  await mkdir(path.dirname(f), { recursive: true })
  await writeFile(f, JSON.stringify(legends, null, 2), "utf8")
}

export default async function run(i: { op?: string; name?: string; color?: string; outputDir?: unknown }) {
  const op = String(i.op ?? "list").toLowerCase()
  const legends = await load(i)
  if (op === "add") {
    const name = (i.name ?? "").toString().trim()
    if (!name) return { ok: false, error: "name is required to add a legend." }
    if (legends.some((l) => l.name.toLowerCase() === name.toLowerCase())) return { ok: true, legends, note: "Legend already exists." }
    const color = ((i.color ?? "").toString().trim()) || "#94a3b8"
    const next = [...legends, { name, color }]
    await save(next, i)
    return { ok: true, legends: next, added: { name, color } }
  }
  if (op === "remove" || op === "delete") {
    const name = (i.name ?? "").toString().trim()
    const next = legends.filter((l) => l.name.toLowerCase() !== name.toLowerCase())
    await save(next, i)
    return { ok: true, legends: next, removed: name }
  }
  return { ok: true, legends }
}
