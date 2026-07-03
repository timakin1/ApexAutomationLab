import { copyFile, mkdir, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

// Copy a file INTO the calendar's media library ({project}/output/marketing-calendar/
// media/). This is how every other app (Generative Studio, a folder picker, the chat)
// DEPOSITS media for the calendar: hand it a local absolute path or an https URL and
// it lands in the shared media folder, returned as a relative "media/<name>" path the
// composer can attach to a post. The engine injects `outputDir`.
type Ctx = { outputDir?: unknown }
function legacyDir(): string {
  const folder = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
  const marker = `${path.sep}.openanalyst${path.sep}plugins${path.sep}`
  const i = folder.indexOf(marker)
  if (i < 0) return folder
  return path.join(folder.slice(0, i), "output", path.basename(folder))
}
function mediaDir(ctx: Ctx): string {
  const dir = ctx.outputDir
  const base = typeof dir === "string" && dir.trim() ? dir : legacyDir()
  return path.join(base, "media")
}
function sanitize(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^\.+/, "").slice(0, 128)
  return cleaned || "file"
}

export default async function run(
  i: Ctx & { source?: string; path?: string; url?: string; filename?: string },
) {
  const dir = mediaDir(i)
  await mkdir(dir, { recursive: true })
  const source = (i.source ?? i.path ?? i.url ?? "").toString().trim()
  if (!source) return { ok: false, error: "source (an absolute file path or https URL) is required." }

  const rawName = i.filename?.toString().trim() || path.basename(source.split("?")[0]) || "file"
  let base = sanitize(rawName)
  if (!path.extname(base) && /\.[a-z0-9]+($|\?)/i.test(source)) {
    base += path.extname(source.split("?")[0])
  }
  // De-dupe: media/foo.png → media/foo-1.png if taken.
  const ext = path.extname(base)
  const stem = base.slice(0, base.length - ext.length)
  let target = path.join(dir, base)
  let n = 1
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      await stat(target)
      target = path.join(dir, `${stem}-${n}${ext}`)
      n++
    } catch {
      break
    }
  }

  try {
    if (/^https?:\/\//i.test(source)) {
      const res = await fetch(source)
      if (!res.ok) return { ok: false, error: `download failed: HTTP ${res.status}` }
      await writeFile(target, Buffer.from(await res.arrayBuffer()))
    } else {
      await copyFile(source, target)
    }
  } catch (e) {
    return { ok: false, error: `import failed: ${e instanceof Error ? e.message : String(e)}` }
  }
  const name = path.basename(target)
  return { ok: true, name, path: `media/${name}` }
}
