// presentations/scripts/app.ts — THE COHESIVE APP-MODULE for the Presentations plugin.
//
// A file-defined port of origin/main's packages/plugin-presenton INTENT (create,
// edit, and export presentations) into MY clean file-defined architecture —
// WITHOUT the heavy Python sidecar. The origin spawned a local Presenton runtime
// (process.ts / gateway.ts) over workspace SQLite; that whole transport is DROPPED.
//
// In my architecture a presentation is just DATA: a deck of slides held in one
// portable JSON store (output/presentations/state/decks.json, mkdir-on-demand). The LLM authors slide
// content (title + bullets + speaker notes) directly via the local tools, and the
// deck renders as the canvas artifact (compose) — no sidecar, no external auth.
//
// BINDING-AUTH MODEL APPLIED:
//   • This app.ts is the LOCAL brain only (state CRUD + compose helpers + an
//     export-to-HTML/Markdown serializer). It does NO external I/O.
//   • There is intentionally NO http/mcp tool: building a deck is local authoring.
//     (If a future export-to-PPTX backend is wired, that becomes a separate
//     binding: mcp tool over the Smartwork bridge — not added here.)
//
// Mirrors crm-store.ts / email/app.ts persistence: a single portable file, a
// load→mutate→save in-process write queue, state travels in project output.

import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

// Plugin OUTPUTS live in {project}/output/<id>/ (mirrors the engine's pluginOutputDir);
// install/definition files stay in .openanalyst/plugins/<id>/. Derived from the plugin
// folder path so script-owned state lands where the engine migration also puts it.
function pluginOutputDir(folderDir: string): string {
  const marker = `${path.sep}.openanalyst${path.sep}plugins${path.sep}`
  const i = folderDir.indexOf(marker)
  if (i < 0) return folderDir
  return path.join(folderDir.slice(0, i), "output", path.basename(folderDir))
}

// ── Types ────────────────────────────────────────────────────────────────────────

export type SlideLayout = "title" | "bullets" | "two-column" | "quote" | "image" | "section"

export type Slide = {
  id: string
  layout: SlideLayout
  title: string
  subtitle?: string
  bullets: string[]
  notes?: string
  imageUrl?: string
  order: number
}

export type Deck = {
  id: string
  title: string
  subtitle?: string
  theme: string
  audience?: string
  slides: Slide[]
  createdAt: number
  updatedAt: number
}

export type Store = {
  version: number
  activeDeckId: string
  decks: Deck[]
}

const THEMES = ["default", "midnight", "minimal", "vibrant", "mono"]

function storeFile(): string {
  // Installed plugin path → {project}/output/presentations/state/decks.json.
  return path.join(pluginOutputDir(path.dirname(path.dirname(fileURLToPath(import.meta.url)))), "state", "decks.json")
}

function seed(): Store {
  return { version: 1, activeDeckId: "", decks: [] }
}

async function loadStore(): Promise<Store> {
  try {
    const parsed = JSON.parse(await readFile(storeFile(), "utf8")) as Partial<Store>
    return normalize(parsed)
  } catch {
    const s = seed()
    await saveStore(s)
    return s
  }
}

let writeChain: Promise<void> = Promise.resolve()
async function saveStore(s: Store): Promise<void> {
  const run = async () => {
    const file = storeFile()
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, JSON.stringify(s, null, 2), "utf8")
  }
  writeChain = writeChain.then(run, run)
  return writeChain
}

async function mutate<T>(fn: (s: Store) => T | Promise<T>): Promise<T> {
  const s = await loadStore()
  const result = await fn(s)
  await saveStore(s)
  return result
}

function normalize(p: Partial<Store>): Store {
  const decks = (Array.isArray(p.decks) ? p.decks : []).map((d) => ({
    id: d.id,
    title: d.title ?? "Untitled deck",
    subtitle: d.subtitle,
    theme: THEMES.includes(d.theme ?? "") ? d.theme! : "default",
    audience: d.audience,
    slides: (Array.isArray(d.slides) ? d.slides : [])
      .map((sl, i) => ({
        id: sl.id,
        layout: (LAYOUTS.includes(sl.layout as SlideLayout) ? sl.layout : "bullets") as SlideLayout,
        title: sl.title ?? "",
        subtitle: sl.subtitle,
        bullets: Array.isArray(sl.bullets) ? sl.bullets.map(String) : [],
        notes: sl.notes,
        imageUrl: sl.imageUrl,
        order: typeof sl.order === "number" ? sl.order : i,
      }))
      .sort((a, b) => a.order - b.order),
    createdAt: d.createdAt ?? Date.now(),
    updatedAt: d.updatedAt ?? Date.now(),
  }))
  const activeDeckId = p.activeDeckId && decks.some((d) => d.id === p.activeDeckId) ? p.activeDeckId : decks[0]?.id ?? ""
  return { version: p.version ?? 1, activeDeckId, decks }
}

const LAYOUTS: SlideLayout[] = ["title", "bullets", "two-column", "quote", "image", "section"]

// ── helpers ────────────────────────────────────────────────────────────────────

let counter = 0
function rid(prefix: string): string {
  counter = (counter + 1) % 1_000_000
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`
}

function text(value: unknown, fallback = ""): string {
  if (typeof value === "string" && value.trim()) return value.trim()
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  return fallback
}

function layoutOf(value: unknown): SlideLayout {
  const v = text(value).toLowerCase().replace(/\s+/g, "-")
  return (LAYOUTS.includes(v as SlideLayout) ? v : "bullets") as SlideLayout
}

// Parse bullets from a JSON array, a newline list, or a "; "-separated string.
function parseBullets(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((s) => s.trim()).filter(Boolean)
  const s = text(value)
  if (!s) return []
  try {
    const parsed = JSON.parse(s)
    if (Array.isArray(parsed)) return parsed.map(String).map((x) => x.trim()).filter(Boolean)
  } catch {
    /* not JSON */
  }
  return s
    .split(/\r?\n|•|;|•/)
    .map((x) => x.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean)
}

function activeDeck(s: Store): Deck | undefined {
  return s.decks.find((d) => d.id === s.activeDeckId) ?? s.decks[0]
}

function resolveDeck(s: Store, deckId?: string): Deck | undefined {
  const id = text(deckId)
  if (id) return s.decks.find((d) => d.id === id)
  return activeDeck(s)
}

function deckSummaryRow(s: Store, d: Deck) {
  return {
    id: d.id,
    title: d.title,
    name: d.title,
    subtitle: d.subtitle ?? "",
    theme: d.theme,
    audience: d.audience ?? "",
    slideCount: d.slides.length,
    status: d.id === s.activeDeckId ? "active" : `${d.slides.length} slides`,
    active: d.id === s.activeDeckId,
    updatedAt: d.updatedAt,
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  PUBLIC HANDLER API — each thin tools/*.md binds to one via app#<handler>
// ════════════════════════════════════════════════════════════════════════════

// ── Account / summary ──

export async function summary() {
  const s = await loadStore()
  const active = activeDeck(s)
  const slideCount = s.decks.reduce((sum, d) => sum + d.slides.length, 0)
  return {
    deckCount: s.decks.length,
    slideCount,
    activeDeck: active?.title ?? "",
    activeDeckId: active?.id ?? "",
    activeSlideCount: active?.slides.length ?? 0,
  }
}

// ── Decks (the Library native feature) ──

export async function listDecks() {
  const s = await loadStore()
  return s.decks.map((d) => deckSummaryRow(s, d))
}

export async function getDeck(input: { id?: string }) {
  const s = await loadStore()
  const d = resolveDeck(s, input.id)
  if (!d) return { ok: false, error: `No deck "${input.id}".` }
  return { ok: true, deck: d }
}

export async function createDeck(input: { title?: string; subtitle?: string; theme?: string; audience?: string }) {
  return mutate((s) => {
    const title = text(input.title) || "Untitled deck"
    const deck: Deck = {
      id: rid("deck"),
      title,
      subtitle: text(input.subtitle) || undefined,
      theme: THEMES.includes(text(input.theme)) ? text(input.theme) : "default",
      audience: text(input.audience) || undefined,
      slides: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    // A title slide to start.
    deck.slides.push({
      id: rid("sl"),
      layout: "title",
      title,
      subtitle: deck.subtitle,
      bullets: [],
      order: 0,
    })
    s.decks.push(deck)
    s.activeDeckId = deck.id
    return { ok: true, deck }
  })
}

export async function updateDeck(input: { id?: string; title?: string; subtitle?: string; theme?: string; audience?: string }) {
  return mutate((s) => {
    const d = resolveDeck(s, input.id)
    if (!d) return { ok: false, error: `No deck "${input.id}".` }
    if (text(input.title)) d.title = text(input.title)
    if (input.subtitle !== undefined) d.subtitle = text(input.subtitle) || undefined
    if (THEMES.includes(text(input.theme))) d.theme = text(input.theme)
    if (input.audience !== undefined) d.audience = text(input.audience) || undefined
    d.updatedAt = Date.now()
    return { ok: true, deck: deckSummaryRow(s, d) }
  })
}

export async function deleteDeck(input: { id?: string }) {
  return mutate((s) => {
    const id = text(input.id)
    const idx = s.decks.findIndex((d) => d.id === id)
    if (idx < 0) return { ok: false, error: `No deck "${id}".` }
    s.decks.splice(idx, 1)
    if (s.activeDeckId === id) s.activeDeckId = s.decks[0]?.id ?? ""
    return { ok: true, deleted: id }
  })
}

export async function setActiveDeck(input: { id?: string }) {
  return mutate((s) => {
    const id = text(input.id)
    if (!s.decks.some((d) => d.id === id)) return { ok: false, error: `No deck "${id}".` }
    s.activeDeckId = id
    return { ok: true, activeDeckId: id }
  })
}

// ── Slides (LLM-authored content) ──

function nextOrder(d: Deck): number {
  return d.slides.reduce((max, sl) => Math.max(max, sl.order), -1) + 1
}

export async function addSlide(input: { deckId?: string; layout?: string; title?: string; subtitle?: string; bullets?: unknown; notes?: string; imageUrl?: string; position?: unknown }) {
  return mutate((s) => {
    const d = resolveDeck(s, input.deckId)
    if (!d) return { ok: false, error: `No deck "${input.deckId}".` }
    const slide: Slide = {
      id: rid("sl"),
      layout: layoutOf(input.layout),
      title: text(input.title),
      subtitle: text(input.subtitle) || undefined,
      bullets: parseBullets(input.bullets),
      notes: text(input.notes) || undefined,
      imageUrl: text(input.imageUrl) || undefined,
      order: nextOrder(d),
    }
    // Optional insert position (1-based) — shift later slides down.
    const pos = Number(input.position)
    if (Number.isFinite(pos) && pos >= 1 && pos <= d.slides.length) {
      const insertAt = Math.floor(pos) - 1
      d.slides.forEach((sl) => {
        if (sl.order >= insertAt) sl.order += 1
      })
      slide.order = insertAt
    }
    d.slides.push(slide)
    d.slides.sort((a, b) => a.order - b.order)
    d.slides.forEach((sl, i) => (sl.order = i))
    d.updatedAt = Date.now()
    return { ok: true, slide, slideCount: d.slides.length }
  })
}

export async function updateSlide(input: { deckId?: string; id?: string; layout?: string; title?: string; subtitle?: string; bullets?: unknown; notes?: string; imageUrl?: string }) {
  return mutate((s) => {
    const d = resolveDeck(s, input.deckId)
    if (!d) return { ok: false, error: `No deck "${input.deckId}".` }
    const slide = d.slides.find((sl) => sl.id === text(input.id))
    if (!slide) return { ok: false, error: `No slide "${input.id}".` }
    if (input.layout !== undefined && text(input.layout)) slide.layout = layoutOf(input.layout)
    if (input.title !== undefined) slide.title = text(input.title)
    if (input.subtitle !== undefined) slide.subtitle = text(input.subtitle) || undefined
    if (input.bullets !== undefined) slide.bullets = parseBullets(input.bullets)
    if (input.notes !== undefined) slide.notes = text(input.notes) || undefined
    if (input.imageUrl !== undefined) slide.imageUrl = text(input.imageUrl) || undefined
    d.updatedAt = Date.now()
    return { ok: true, slide }
  })
}

export async function deleteSlide(input: { deckId?: string; id?: string }) {
  return mutate((s) => {
    const d = resolveDeck(s, input.deckId)
    if (!d) return { ok: false, error: `No deck "${input.deckId}".` }
    const idx = d.slides.findIndex((sl) => sl.id === text(input.id))
    if (idx < 0) return { ok: false, error: `No slide "${input.id}".` }
    d.slides.splice(idx, 1)
    d.slides.forEach((sl, i) => (sl.order = i))
    d.updatedAt = Date.now()
    return { ok: true, deleted: input.id, slideCount: d.slides.length }
  })
}

export async function reorderSlides(input: { deckId?: string; order?: unknown }) {
  return mutate((s) => {
    const d = resolveDeck(s, input.deckId)
    if (!d) return { ok: false, error: `No deck "${input.deckId}".` }
    const order = parseBullets(input.order) // reuse the array/CSV parser for the id list
    if (!order.length) return { ok: false, error: "order must be a list of slide ids." }
    const byId = new Map(d.slides.map((sl) => [sl.id, sl]))
    const reordered: Slide[] = []
    order.forEach((id) => {
      const sl = byId.get(id)
      if (sl) {
        reordered.push(sl)
        byId.delete(id)
      }
    })
    // Append any slides not named in the order list, preserving their relative order.
    for (const sl of d.slides) if (byId.has(sl.id)) reordered.push(sl)
    reordered.forEach((sl, i) => (sl.order = i))
    d.slides = reordered
    d.updatedAt = Date.now()
    return { ok: true, order: d.slides.map((sl) => sl.id) }
  })
}

// ── Outline import: build a whole deck from a structured outline in one call ─────
//
// `outline` is a JSON array of slide specs (or a markdown-ish outline string the
// agent already structured). Lets the LLM draft a full deck, then the user edits.

export async function buildFromOutline(input: { deckId?: string; title?: string; theme?: string; audience?: string; outline?: unknown; replace?: unknown }) {
  return mutate((s) => {
    let d = resolveDeck(s, input.deckId)
    if (!d) {
      const title = text(input.title) || "New deck"
      d = {
        id: rid("deck"),
        title,
        theme: THEMES.includes(text(input.theme)) ? text(input.theme) : "default",
        audience: text(input.audience) || undefined,
        slides: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
      s.decks.push(d)
      s.activeDeckId = d.id
    }
    if (text(input.title)) d.title = text(input.title)
    if (THEMES.includes(text(input.theme))) d.theme = text(input.theme)
    if (text(input.audience)) d.audience = text(input.audience)

    let specs: Array<Record<string, unknown>> = []
    if (Array.isArray(input.outline)) specs = input.outline.map((x) => (typeof x === "object" && x ? (x as Record<string, unknown>) : { title: String(x) }))
    else if (typeof input.outline === "string" && input.outline.trim()) {
      try {
        const parsed = JSON.parse(input.outline)
        if (Array.isArray(parsed)) specs = parsed.map((x) => (typeof x === "object" && x ? x : { title: String(x) }))
      } catch {
        // Treat as a markdown outline: each non-empty line that isn't a bullet is a slide title.
        specs = input.outline
          .split(/\r?\n/)
          .map((line) => line.trimEnd())
          .filter((line) => line.trim() && !/^\s*[-*•]/.test(line))
          .map((line) => ({ title: line.replace(/^#+\s*/, "").trim() }))
      }
    }
    if (!specs.length) return { ok: false, error: "outline must be a JSON array of slide specs or an outline string." }

    const replace = text(input.replace).toLowerCase() === "true" || input.replace === true
    if (replace) d.slides = []
    let order = nextOrder(d)
    for (const spec of specs) {
      d.slides.push({
        id: rid("sl"),
        layout: layoutOf(spec.layout),
        title: text(spec.title),
        subtitle: text(spec.subtitle) || undefined,
        bullets: parseBullets(spec.bullets ?? spec.points ?? spec.content),
        notes: text(spec.notes) || undefined,
        imageUrl: text(spec.imageUrl) || undefined,
        order: order++,
      })
    }
    d.slides.sort((a, b) => a.order - b.order)
    d.slides.forEach((sl, i) => (sl.order = i))
    d.updatedAt = Date.now()
    return { ok: true, deckId: d.id, slideCount: d.slides.length }
  })
}

// ── Export: serialize the active deck to standalone HTML or Markdown ─────────────

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

function slideHtml(slide: Slide): string {
  const bullets = slide.bullets.length
    ? `<ul>${slide.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`
    : ""
  const subtitle = slide.subtitle ? `<h2>${escapeHtml(slide.subtitle)}</h2>` : ""
  const image = slide.imageUrl ? `<img src="${escapeHtml(slide.imageUrl)}" alt="${escapeHtml(slide.title)}" />` : ""
  return `<section class="slide layout-${slide.layout}"><h1>${escapeHtml(slide.title)}</h1>${subtitle}${image}${bullets}</section>`
}

export async function exportDeck(input: { deckId?: string; format?: string }) {
  const s = await loadStore()
  const d = resolveDeck(s, input.deckId)
  if (!d) return { ok: false, error: `No deck "${input.deckId}".` }
  const format = text(input.format).toLowerCase() === "markdown" ? "markdown" : "html"
  if (format === "markdown") {
    const md = [`# ${d.title}`, d.subtitle ? `*${d.subtitle}*` : "", ""]
    for (const sl of d.slides) {
      md.push(`## ${sl.title}`)
      if (sl.subtitle) md.push(`### ${sl.subtitle}`)
      for (const b of sl.bullets) md.push(`- ${b}`)
      if (sl.notes) md.push(`\n> Notes: ${sl.notes}`)
      md.push("")
    }
    return { ok: true, format, count: d.slides.length, data: md.join("\n") }
  }
  const slides = d.slides.map(slideHtml).join("\n")
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(d.title)}</title><style>
:root{color-scheme:light dark}body{margin:0;font-family:system-ui,sans-serif}
.slide{min-height:100vh;display:flex;flex-direction:column;justify-content:center;padding:6vh 8vw;box-sizing:border-box;border-bottom:1px solid #8884}
.slide h1{font-size:3rem;margin:0 0 .5rem}.slide h2{font-size:1.5rem;font-weight:400;opacity:.7;margin:0 0 1rem}
.slide ul{font-size:1.5rem;line-height:1.8}.slide img{max-width:80%;max-height:50vh;object-fit:contain}
.layout-title{align-items:center;text-align:center}.layout-section{align-items:center;text-align:center;background:#1118}
.layout-quote h1{font-style:italic;font-weight:400}
</style></head><body>${slides}</body></html>`
  return { ok: true, format, count: d.slides.length, data: html }
}

// ── Canvas render block: the deck as a preview block for the artifact surface ─────
//
// Returns the active deck serialized to HTML so the compose path / canvas can show
// the live rendered deck (like a Claude artifact). Used by the compose tool.

export async function renderBlock(input: { deckId?: string }) {
  const s = await loadStore()
  const d = resolveDeck(s, input.deckId)
  if (!d) {
    return { ok: false, error: "No deck to render. Create one first." }
  }
  const exported = await exportDeck({ deckId: d.id, format: "html" })
  return {
    ok: true,
    deckId: d.id,
    title: d.title,
    slideCount: d.slides.length,
    html: "data" in exported ? exported.data : "",
    slides: d.slides.map((sl) => ({ id: sl.id, title: sl.title, layout: sl.layout, bulletCount: sl.bullets.length })),
  }
}
