// Dashboard cross-plugin artifact aggregation. Every plugin app writes its produced
// files to {project}/output/<pluginId>/; the Dashboard reads ALL of them so it can
// surface and render the workspace's viewable artifacts (HTML, PDF, Markdown, text,
// images). AI-context layers (context/knowledge/memory) live in each plugin's OWN
// folder, NOT output/, so they never appear here. Pure read; no writes.
import { readdir, readFile, stat } from "node:fs/promises"
import path from "node:path"

// Renderable artifact extensions the Dashboard can preview.
const RENDERABLE: Record<string, string> = {
  ".html": "html",
  ".htm": "html",
  ".pdf": "pdf",
  ".md": "markdown",
  ".markdown": "markdown",
  ".txt": "text",
  ".csv": "text",
  ".png": "image",
  ".jpg": "image",
  ".jpeg": "image",
  ".gif": "image",
  ".svg": "image",
  ".webp": "image",
}
// output/<id>/ subdirs that hold non-viewable runtime data, never artifacts.
const SKIP_DIRS = new Set(["state", "db", "node_modules"])

type Artifact = { pluginId: string; title: string; path: string; type: string; bytes: number; modified: number }

// Returns a flat array (most recent first) so a view's `repeat` can render it
// directly and the agent gets the full list. Empty array = nothing produced yet.
export async function listArtifacts(i: { root?: string }): Promise<Artifact[]> {
  const root = String(i?.root ?? "").trim()
  if (!root) return []
  const outputDir = path.join(root, "output")

  let pluginDirs: string[]
  try {
    pluginDirs = (await readdir(outputDir, { withFileTypes: true }))
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort()
  } catch {
    return [] // no output produced yet
  }

  const artifacts: Artifact[] = []
  async function walk(pluginId: string, dir: string, rel: string): Promise<void> {
    let entries: { name: string; isDirectory(): boolean }[]
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const e of entries) {
      if (e.name.startsWith(".")) continue
      const abs = path.join(dir, e.name)
      const r = rel ? `${rel}/${e.name}` : e.name
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) await walk(pluginId, abs, r)
        continue
      }
      const type = RENDERABLE[path.extname(e.name).toLowerCase()]
      if (!type) continue
      const info = await stat(abs).catch(() => undefined)
      artifacts.push({
        pluginId,
        title: e.name,
        path: `output/${pluginId}/${r}`,
        type,
        bytes: info?.size ?? 0,
        modified: Math.floor(info?.mtimeMs ?? 0),
      })
    }
  }
  for (const pid of pluginDirs) await walk(pid, path.join(outputDir, pid), "")
  artifacts.sort((a, b) => b.modified - a.modified)
  return artifacts
}

const TEXT_TYPES = new Set(["html", "markdown", "text"])

// Read one artifact's content so the Dashboard can open it in a tab. Only paths under
// output/ are allowed (no traversal). Text artifacts (html/markdown/text/csv) return
// their content for ArtifactRenderer; binary ones (pdf/image) return a relative `src`
// the app loads through the host file bridge instead of inlined bytes.
export async function readArtifact(i: { root?: string; path?: string }) {
  const root = String(i?.root ?? "").trim()
  const rel = path.posix.normalize(String(i?.path ?? "").trim().replaceAll("\\", "/"))
  if (!root) return { ok: false as const, error: "No project root available." }
  if (!rel || !rel.startsWith("output/") || rel.includes("..")) {
    return { ok: false as const, error: "Path must be a file under output/." }
  }
  const ext = path.extname(rel).toLowerCase()
  const type =
    ext === ".html" || ext === ".htm"
      ? "html"
      : ext === ".md" || ext === ".markdown"
        ? "markdown"
        : ext === ".txt" || ext === ".csv"
          ? "text"
          : ext === ".pdf"
            ? "pdf"
            : "image"
  if (!TEXT_TYPES.has(type)) {
    // Binary: the app renders it via the host file bridge using this relative path.
    return { ok: true as const, path: rel, type, src: rel }
  }
  try {
    const content = await readFile(path.join(root, rel), "utf8")
    return { ok: true as const, path: rel, type, content }
  } catch {
    return { ok: false as const, error: `Could not read ${rel}.` }
  }
}
