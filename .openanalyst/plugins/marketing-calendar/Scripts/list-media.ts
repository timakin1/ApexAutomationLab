import { mkdir, readdir, stat } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

// The calendar's MEDIA library lives in the plugin's project-scoped output dir:
// {project}/output/marketing-calendar/media/. The engine injects `outputDir` into
// the script input; resolve there so the library is the SAME folder events persist
// to and other apps deposit into. Fall back to the import.meta.url path for tests.
type Ctx = { outputDir?: unknown } | undefined
function legacyDir(): string {
  const folder = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
  const marker = `${path.sep}.openanalyst${path.sep}plugins${path.sep}`
  const i = folder.indexOf(marker)
  if (i < 0) return folder
  return path.join(folder.slice(0, i), "output", path.basename(folder))
}
function mediaDir(ctx: Ctx): string {
  const dir = ctx?.outputDir
  const base = typeof dir === "string" && dir.trim() ? dir : legacyDir()
  return path.join(base, "media")
}

const IMAGE = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".avif", ".bmp"])
const VIDEO = new Set([".mp4", ".mov", ".webm", ".m4v", ".avi", ".mkv"])
function kindOf(name: string): "image" | "video" | "file" {
  const e = path.extname(name).toLowerCase()
  return IMAGE.has(e) ? "image" : VIDEO.has(e) ? "video" : "file"
}

// marketing.list_media — the files in the calendar's media library. The composer's
// media picker lists these; each `path` ("media/<name>") is what a post stores +
// what assetUrl() resolves for thumbnails. Read-only, no inputs.
export default async function run(i: Ctx = {}) {
  const dir = mediaDir(i)
  await mkdir(dir, { recursive: true }).catch(() => {})
  let names: string[] = []
  try {
    names = await readdir(dir)
  } catch {
    names = []
  }
  const media: { name: string; path: string; kind: string; size: number; modified: number }[] = []
  for (const name of names) {
    if (name.startsWith(".")) continue
    try {
      const s = await stat(path.join(dir, name))
      if (!s.isFile()) continue
      media.push({ name, path: `media/${name}`, kind: kindOf(name), size: s.size, modified: s.mtimeMs })
    } catch {
      // skip unreadable entries
    }
  }
  media.sort((a, b) => b.modified - a.modified)
  return { ok: true, dir, media }
}
