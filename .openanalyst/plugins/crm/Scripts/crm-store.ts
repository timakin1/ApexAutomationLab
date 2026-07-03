// crm-store — the CRM's portable, metadata-driven data layer.
//
// EVERYTHING about a CRM is DATA: projects (Twenty-style workspaces) own objects
// (companies/people/opportunities + any custom object), objects own fields
// (custom columns), records reference fields by key, and views carry their own
// table/board(kanban) config (groupBy/visibleFields/sort/filters). This legacy
// helper keeps a portable JSON file for fallback workflows and file-readable
// context. Live OA-03 CRM app state is SQLite when runtime tools are visible.
//
// Renderer constraints captured here (the host renderer is unchanged):
//  • A render-facing field.type is ONE of 8 the renderer can draw:
//    text|textarea|select|currency|date|number|boolean|relation. Richer Twenty
//    FieldMetadataTypes live in field.metaType and are mapped DOWN to one of the 8.
//  • The kanban board hardcodes object:"opportunity" for stage drag, so the
//    pipeline object MUST be keyed "opportunity".
//  • Each row the renderer reads needs { object, id, title, stage?, ...values }.
//  • FORMULA fields are NEVER stored; computed at render/query time by a tiny
//    SAFE evaluator (numbers, sibling field keys, + - * / ( ) only — never eval()).

// OA-03 runtime note: this file is the legacy portable file-store helper. The
// live CRM app should use SQLite through `crm.view`, `crm.command`, and
// `crm.data_version` when those runtime tools are visible.

import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { mirrorSnapshot } from "./plugin-store.ts"

// ── Types (object/field defs are DATA, Twenty parity) ──────────────────────────

export type BaseFieldType =
  | "text"
  | "textarea"
  | "select"
  | "currency"
  | "date"
  | "number"
  | "boolean"
  | "relation"

export type SelectOption = { label: string; value: string }

export type RelationSpec = {
  cardinality: "manyToOne" | "oneToMany" | "manyToMany" | "oneToOne"
  targetObject: string
  inverseKey?: string
}

export type FieldDef = {
  key: string
  label: string
  type: BaseFieldType
  // Richer Twenty type stored for fidelity; mapped DOWN to `type` for the block.
  metaType?: string
  options?: SelectOption[]
  // Relation target object key (also surfaced via `relation`).
  object?: string
  relation?: RelationSpec
  formula?: string
  currencyCode?: string
  required?: boolean
  unique?: boolean
  readOnly?: boolean
  order: number
  default?: unknown
  // For a pipeline "stage"-style select field: which option values count as
  // won / lost (closed). Data-driven so a custom pipeline's terminal stages are
  // understood by the dashboard/metrics instead of a hardcoded {customer,won,lost}.
  wonValues?: string[]
  lostValues?: string[]
}

export type CrmObjectDef = {
  key: string
  label: string
  singular: string
  icon?: string
  description?: string
  isStandard?: boolean
  active: boolean
  titleField: string
  fields: FieldDef[]
}

export type FilterCondition = { field: string; operator: string; value?: unknown }
export type FilterGroup = { op: "and" | "or"; conditions: (FilterCondition | FilterGroup)[] }

export type SortSpec = { field: string; dir: "asc" | "desc" }

export type ViewDef = {
  id: string
  object: string
  label: string
  mode: "table" | "board"
  groupBy?: string
  visibleFields?: string[]
  sort?: SortSpec[]
  filters?: FilterGroup
}

export type CrmRecord = {
  id: string
  object: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

export type RelationDef = {
  id: string
  name: string
  cardinality: RelationSpec["cardinality"]
  fromObject: string
  fromField: string
  toObject: string
  toField: string
}

export type TimelineEntry = {
  id: string
  object: string
  recordId: string
  kind: string
  title: string
  at: number
}

export type Project = {
  id: string
  name: string
  icon?: string
  createdAt: number
  currency?: string
  activeObject?: string
  objects: CrmObjectDef[]
  records: Record<string, CrmRecord[]>
  relations: RelationDef[]
  views: ViewDef[]
  timeline: TimelineEntry[]
}

export type Store = {
  version: number
  activeProjectId: string
  projects: Project[]
}

// ── Persistence (single portable file; same as the old store) ──────────────────

function folderDir(): string {
  return path.dirname(path.dirname(fileURLToPath(import.meta.url))) // …/crm/scripts → …/crm
}
// Plugin OUTPUTS live in {project}/output/<id>/ (mirrors the engine's pluginOutputDir);
// install/definition files stay in .openanalyst/plugins/<id>/. Derived from the plugin
// folder path so script-owned state lands where the engine migration also puts it.
function pluginOutputDir(folderDir: string): string {
  const marker = `${path.sep}.openanalyst${path.sep}plugins${path.sep}`
  const i = folderDir.indexOf(marker)
  if (i < 0) return folderDir
  return path.join(folderDir.slice(0, i), "output", path.basename(folderDir))
}
function legacyStoreFile(): string {
  return path.join(pluginOutputDir(folderDir()), "state", "crm.json")
}
function storeDbFile(): string {
  return path.join(pluginOutputDir(folderDir()), "state", "crm.db")
}

type SqliteDriver = {
  run(sql: string, params?: readonly unknown[]): void
  get(sql: string, params?: readonly unknown[]): Record<string, unknown> | undefined
  close(): void
}

async function tryNodeSqlite(file: string): Promise<SqliteDriver | undefined> {
  try {
    const mod = (await import("node:sqlite")) as {
      DatabaseSync?: new (p: string) => {
        exec(sql: string): void
        prepare(sql: string): {
          run(...p: unknown[]): unknown
          get(...p: unknown[]): unknown
        }
        close(): void
      }
    }
    if (!mod.DatabaseSync) return undefined
    const db = new mod.DatabaseSync(file)
    return {
      run: (sql, params = []) => {
        db.prepare(sql).run(...params)
      },
      get: (sql, params = []) => (db.prepare(sql).get(...params) as Record<string, unknown> | undefined) ?? undefined,
      close: () => db.close(),
    }
  } catch {
    return undefined
  }
}

async function tryBunSqlite(file: string): Promise<SqliteDriver | undefined> {
  try {
    const mod = (await import("bun:sqlite")) as {
      Database?: new (p: string) => {
        exec(sql: string): void
        query(sql: string): { run(...p: unknown[]): unknown; get(...p: unknown[]): unknown }
        close(): void
      }
    }
    if (!mod.Database) return undefined
    const db = new mod.Database(file)
    return {
      run: (sql, params = []) => {
        db.query(sql).run(...params)
      },
      get: (sql, params = []) => (db.query(sql).get(...params) as Record<string, unknown> | undefined) ?? undefined,
      close: () => db.close(),
    }
  } catch {
    return undefined
  }
}

async function openStoreDb(): Promise<SqliteDriver | undefined> {
  const file = storeDbFile()
  await mkdir(path.dirname(file), { recursive: true })
  const db = (await tryNodeSqlite(file)) ?? (await tryBunSqlite(file))
  if (!db) return undefined
  db.run("CREATE TABLE IF NOT EXISTS crm_store (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at INTEGER NOT NULL)")
  db.run(
    "CREATE TABLE IF NOT EXISTS crm_projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, icon TEXT, currency TEXT, active_object TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)",
  )
  db.run(
    "CREATE TABLE IF NOT EXISTS crm_records (project_id TEXT NOT NULL, object_key TEXT NOT NULL, id TEXT NOT NULL, title TEXT NOT NULL, data TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (project_id, object_key, id))",
  )
  return db
}

async function readSqliteStore(): Promise<Store | undefined> {
  const db = await openStoreDb()
  if (!db) return undefined
  try {
    const row = db.get("SELECT v FROM crm_store WHERE k = ?", ["store"])
    if (!row || typeof row.v !== "string") return undefined
    return JSON.parse(row.v) as Store
  } catch {
    return undefined
  } finally {
    db.close()
  }
}

async function writeSqliteStore(s: Store): Promise<boolean> {
  const db = await openStoreDb()
  if (!db) return false
  try {
    const updatedAt = Date.now()
    db.run(
      "INSERT INTO crm_store (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at",
      ["store", JSON.stringify(s), updatedAt],
    )
    db.run("DELETE FROM crm_projects")
    db.run("DELETE FROM crm_records")
    for (const project of s.projects) {
      db.run(
        "INSERT INTO crm_projects (id, name, icon, currency, active_object, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          project.id,
          project.name,
          project.icon ?? null,
          project.currency ?? null,
          project.activeObject ?? null,
          project.createdAt,
          updatedAt,
        ],
      )
      for (const object of project.objects) {
        for (const row of project.records[object.key] ?? []) {
          db.run(
            "INSERT INTO crm_records (project_id, object_key, id, title, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
            [project.id, object.key, String(row.id), computeTitle(row, object), JSON.stringify(row), updatedAt],
          )
        }
      }
    }
    return true
  } finally {
    db.close()
  }
}

async function readLegacyStore(): Promise<Store | undefined> {
  try {
    return JSON.parse(await readFile(legacyStoreFile(), "utf8")) as Store
  } catch {
    return undefined
  }
}

// Empty by default — this is the USER'S real CRM, not mock data. The very first
// load seeds ONE project ("My CRM") with the 3 standard objects + default views
// so the surfaces aren't empty, but with ZERO records.
function seed(): Store {
  const project = newProject({ name: "My CRM", icon: "crm", currency: "USD" })
  return { version: 1, activeProjectId: project.id, projects: [project] }
}

// A fallback change token for the legacy JSON file-store.
// The plugin-app host polls this and pushes "data-changed" to the UI only when
// it moves, so the records/tabs reload the instant the chat (or anything else)
// mutates output/crm/state/crm.db. Returns 0 before the store exists.
export async function dataVersion(): Promise<number> {
  try {
    const st = await stat(storeDbFile())
    return Math.floor(st.mtimeMs)
  } catch {
    try {
      const st = await stat(legacyStoreFile())
      return Math.floor(st.mtimeMs)
    } catch {
      return 0
    }
  }
}

export async function loadStore(): Promise<Store> {
  const sqlite = await readSqliteStore()
  if (Array.isArray(sqlite?.projects) && sqlite.projects.length) return normalizeStore(sqlite)

  const legacy = await readLegacyStore()
  if (Array.isArray(legacy?.projects) && legacy.projects.length) {
    const s = normalizeStore(legacy)
    await saveStore(s)
    return s
  }

  const s = seed()
  await saveStore(s)
  return s
}

// A compact, cross-plugin-readable view of the CRM. Live OA-03 state is SQLite;
// this mirror is fallback context for cross-plugin summaries.
// Intentionally small and stable.
// Closed-stage helpers — Twenty's terminal won stage is "customer" (we also accept
// a legacy "won"); "lost" is closed-lost. Open = neither.
const WON_STAGES = new Set(["customer", "won"])
const LOST_STAGES = new Set(["lost"])
// Resolve the won/lost option sets for a project's pipeline from the opportunity
// stage field's data-driven wonValues/lostValues, falling back to the Twenty
// defaults so existing stores keep working.
function terminalStageSets(p?: Project): { won: Set<string>; lost: Set<string> } {
  const stageField = p ? getObject(p, "opportunity")?.fields.find((f) => f.key === "stage" && f.type === "select") : undefined
  const won = stageField?.wonValues?.length ? new Set(stageField.wonValues.map((v) => String(v).toLowerCase())) : WON_STAGES
  const lost = stageField?.lostValues?.length ? new Set(stageField.lostValues.map((v) => String(v).toLowerCase())) : LOST_STAGES
  return { won, lost }
}
function isWonStage(stage: unknown, won: Set<string> = WON_STAGES): boolean {
  return won.has(String(stage ?? "").toLowerCase())
}
function isClosedStage(stage: unknown, won: Set<string> = WON_STAGES, lost: Set<string> = LOST_STAGES): boolean {
  const s = String(stage ?? "").toLowerCase()
  return won.has(s) || lost.has(s)
}

export function compactSnapshot(s: Store): unknown {
  const active = activeProject(s)
  const counts: Record<string, number> = {}
  if (active) for (const o of active.objects) counts[o.key] = (active.records[o.key] ?? []).length
  const opportunities = active?.records.opportunity ?? []
  const { won, lost } = terminalStageSets(active)
  const open = opportunities.filter((o) => !isClosedStage(o.stage, won, lost))
  return {
    activeProjectId: s.activeProjectId,
    activeProjectName: active?.name ?? "",
    currency: projectCurrency(active),
    projects: s.projects.map((p) => ({ id: p.id, name: p.name })),
    objects: (active?.objects ?? []).filter((o) => o.active).map((o) => ({ key: o.key, label: o.label })),
    counts,
    openOpportunities: open.length,
    pipelineValue: open.reduce((sum, o) => sum + (Number(o.amount) || 0), 0),
    updatedAt: Date.now(),
  }
}

// Single-file write. saveStore rewrites the whole file; a tiny in-process queue
// serializes concurrent writers (chat + UI + cron) so they don't clobber.
let writeChain: Promise<void> = Promise.resolve()
export async function saveStore(s: Store): Promise<void> {
  const run = async () => {
    if (!(await writeSqliteStore(s))) {
      const file = legacyStoreFile()
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, JSON.stringify(s, null, 2), "utf8")
    }
    // ADDITIVE mirror: after the canonical SQLite write succeeds, copy a compact
    // snapshot into the PROJECT-SCOPED store (keyed by the runtime project dir via
    // the engine handshake). Best-effort — a mirror failure NEVER affects the CRM
    // write (the DB is already persisted above).
    try {
      await mirrorSnapshot({ pluginId: "crm", snapshot: compactSnapshot(s) })
    } catch {
      /* mirror is non-critical; the legacy file write already succeeded */
    }
  }
  writeChain = writeChain.then(run, run)
  return writeChain
}

// Read-modify-write under the same queue so a load→mutate→save is atomic vs other
// mutators. Every write tool routes through this.
async function mutate<T>(fn: (s: Store) => T | Promise<T>): Promise<T> {
  const s = await loadStore()
  const result = await fn(s)
  await saveStore(s)
  return result
}

function normalizeStore(s: Store): Store {
  s.version = s.version ?? 1
  s.projects = (s.projects ?? []).map((p) => {
    const project: Project = {
      id: p.id,
      name: p.name,
      icon: p.icon ?? "crm",
      createdAt: p.createdAt ?? Date.now(),
      currency: p.currency ?? "USD",
      activeObject: p.activeObject,
      objects: (p.objects ?? []).map((o) => ({ ...o, fields: (o.fields ?? []).slice().sort((a, b) => a.order - b.order) })),
      records: p.records ?? {},
      relations: p.relations ?? [],
      views: p.views ?? [],
      timeline: p.timeline ?? [],
    }
    // Bring older stores up to the current standard model (adds Notes/Tasks,
    // the full opportunity pipeline, point-of-contact, canonical relations).
    ensureStandardModel(project)
    for (const o of project.objects) o.fields.sort((a, b) => a.order - b.order)
    return project
  })
  if (!s.activeProjectId || !s.projects.some((p) => p.id === s.activeProjectId)) {
    s.activeProjectId = s.projects[0]?.id ?? ""
  }
  return s
}

// ── id generation ──────────────────────────────────────────────────────────────

let counter = 0
export function ridFor(prefix: string): string {
  counter = (counter + 1) % 1_000_000
  const t = Date.now().toString(36)
  const c = counter.toString(36)
  const r = Math.floor(Math.random() * 1e6).toString(36)
  return `${prefix}_${t}${c}${r}`
}

// ── project helpers ────────────────────────────────────────────────────────────

export function activeProject(s: Store): Project {
  return s.projects.find((p) => p.id === s.activeProjectId) ?? s.projects[0]!
}

export function getObject(p: Project, key?: string): CrmObjectDef | undefined {
  if (!key) return undefined
  return p.objects.find((o) => o.key === key)
}

export function getView(p: Project, id?: string): ViewDef | undefined {
  if (!id) return undefined
  return p.views.find((v) => v.id === id)
}

// Resolve a field on an object by key, tolerating a mismatched case or a human
// label (e.g. "Health" → field key "health"). Makes natural-language field
// references robust.
function resolveField(object: CrmObjectDef, ref?: string): FieldDef | undefined {
  if (!ref) return undefined
  const lower = ref.toLowerCase()
  return (
    object.fields.find((f) => f.key === ref) ??
    object.fields.find((f) => f.key.toLowerCase() === lower) ??
    object.fields.find((f) => f.label.toLowerCase() === lower)
  )
}

function ensureRecordsBucket(p: Project, objectKey: string): CrmRecord[] {
  if (!p.records[objectKey]) p.records[objectKey] = []
  return p.records[objectKey]!
}

// ── the 3 standard objects + default views ────────────────────────────────────

function standardObjects(): CrmObjectDef[] {
  return [
    {
      key: "company",
      label: "Companies",
      singular: "Company",
      icon: "building",
      description: "Business accounts",
      isStandard: true,
      active: true,
      titleField: "name",
      fields: [
        { key: "name", label: "Name", type: "text", required: true, unique: true, order: 0 },
        { key: "domain", label: "Domain", type: "text", order: 1 },
        { key: "employees", label: "Employees", type: "number", order: 2 },
        {
          key: "tier",
          label: "Tier",
          type: "select",
          order: 3,
          options: [
            { label: "SMB", value: "smb" },
            { label: "Enterprise", value: "ent" },
          ],
          default: "smb",
        },
        { key: "arr", label: "ARR", type: "currency", currencyCode: "USD", order: 4 },
      ],
    },
    {
      key: "person",
      label: "People",
      singular: "Contact",
      icon: "users",
      isStandard: true,
      active: true,
      titleField: "name",
      fields: [
        { key: "name", label: "Name", type: "text", required: true, order: 0 },
        { key: "email", label: "Email", type: "text", metaType: "EMAILS", order: 1 },
        { key: "jobTitle", label: "Role", type: "text", order: 2 },
        {
          key: "companyId",
          label: "Company",
          type: "relation",
          object: "company",
          order: 3,
          relation: { cardinality: "manyToOne", targetObject: "company", inverseKey: "people" },
        },
        {
          key: "status",
          label: "Status",
          type: "select",
          order: 4,
          options: [
            { label: "Active", value: "active" },
            { label: "Lead", value: "lead" },
          ],
          default: "active",
        },
        { key: "phone", label: "Phone", type: "text", metaType: "PHONES", order: 5 },
        { key: "city", label: "City", type: "text", order: 6 },
        { key: "linkedin", label: "LinkedIn", type: "text", metaType: "LINKS", order: 7 },
      ],
    },
    {
      key: "opportunity",
      label: "Pipeline",
      singular: "Deal",
      icon: "analytics",
      isStandard: true,
      active: true,
      titleField: "name",
      fields: [
        { key: "name", label: "Name", type: "text", required: true, order: 0 },
        {
          key: "stage",
          label: "Stage",
          type: "select",
          order: 1,
          // Twenty's default Opportunity pipeline (New → Customer). "customer" is the
          // won/terminal stage; "lost" is kept as an extra closed-lost option.
          options: [
            { label: "New", value: "new" },
            { label: "Screening", value: "screening" },
            { label: "Meeting", value: "meeting" },
            { label: "Proposal", value: "proposal" },
            { label: "Customer", value: "customer" },
            { label: "Lost", value: "lost" },
          ],
          default: "new",
        },
        { key: "amount", label: "Amount", type: "currency", currencyCode: "USD", order: 2 },
        { key: "probability", label: "Probability", type: "number", order: 3 },
        {
          key: "weighted",
          label: "Weighted",
          type: "number",
          order: 4,
          metaType: "FORMULA",
          formula: "amount * probability / 100",
          readOnly: true,
        },
        { key: "closeDate", label: "Close date", type: "date", metaType: "DATE_TIME", order: 5 },
        {
          key: "companyId",
          label: "Company",
          type: "relation",
          object: "company",
          order: 6,
          relation: { cardinality: "manyToOne", targetObject: "company", inverseKey: "opportunities" },
        },
        {
          key: "pointOfContact",
          label: "Point of contact",
          type: "relation",
          object: "person",
          order: 7,
          relation: { cardinality: "manyToOne", targetObject: "person", inverseKey: "opportunities" },
        },
      ],
    },
    // ── Notes — free-form notes that attach to any record (Twenty parity) ──
    {
      key: "note",
      label: "Notes",
      singular: "Note",
      icon: "notes",
      description: "Free-form notes attached to records",
      isStandard: true,
      active: true,
      titleField: "title",
      fields: [
        { key: "title", label: "Title", type: "text", required: true, order: 0 },
        { key: "body", label: "Body", type: "textarea", metaType: "RICH_TEXT", order: 1 },
        { key: "author", label: "Author", type: "text", order: 2 },
        { key: "companyId", label: "Company", type: "relation", object: "company", order: 3, relation: { cardinality: "manyToOne", targetObject: "company", inverseKey: "notes" } },
        { key: "personId", label: "Person", type: "relation", object: "person", order: 4, relation: { cardinality: "manyToOne", targetObject: "person", inverseKey: "notes" } },
        { key: "opportunityId", label: "Opportunity", type: "relation", object: "opportunity", order: 5, relation: { cardinality: "manyToOne", targetObject: "opportunity", inverseKey: "notes" } },
      ],
    },
    // ── Tasks — to-dos that attach to any record (Twenty parity) ──
    {
      key: "task",
      label: "Tasks",
      singular: "Task",
      icon: "tasks",
      description: "Action items and to-dos",
      isStandard: true,
      active: true,
      titleField: "title",
      fields: [
        { key: "title", label: "Title", type: "text", required: true, order: 0 },
        {
          key: "status",
          label: "Status",
          type: "select",
          order: 1,
          options: [
            { label: "To do", value: "todo" },
            { label: "In progress", value: "in_progress" },
            { label: "Done", value: "done" },
          ],
          default: "todo",
        },
        { key: "dueAt", label: "Due", type: "date", metaType: "DATE_TIME", order: 2 },
        { key: "assignee", label: "Assignee", type: "text", order: 3 },
        { key: "body", label: "Details", type: "textarea", order: 4 },
        { key: "companyId", label: "Company", type: "relation", object: "company", order: 5, relation: { cardinality: "manyToOne", targetObject: "company", inverseKey: "tasks" } },
        { key: "personId", label: "Person", type: "relation", object: "person", order: 6, relation: { cardinality: "manyToOne", targetObject: "person", inverseKey: "tasks" } },
        { key: "opportunityId", label: "Opportunity", type: "relation", object: "opportunity", order: 7, relation: { cardinality: "manyToOne", targetObject: "opportunity", inverseKey: "tasks" } },
      ],
    },
  ]
}

function defaultViews(): ViewDef[] {
  return [
    {
      id: "view_op_board",
      object: "opportunity",
      label: "Pipeline",
      mode: "board",
      groupBy: "stage",
      visibleFields: ["name", "amount", "probability", "closeDate", "companyId"],
      sort: [{ field: "amount", dir: "desc" }],
      filters: { op: "and", conditions: [{ field: "stage", operator: "is_not", value: "lost" }] },
    },
    {
      id: "view_co_table",
      object: "company",
      label: "All companies",
      mode: "table",
      visibleFields: ["name", "tier", "arr", "employees"],
      sort: [{ field: "name", dir: "asc" }],
      filters: { op: "and", conditions: [] },
    },
    {
      id: "view_pe_table",
      object: "person",
      label: "All people",
      mode: "table",
      visibleFields: ["name", "email", "jobTitle", "companyId", "status"],
      sort: [{ field: "name", dir: "asc" }],
      filters: { op: "and", conditions: [] },
    },
    {
      id: "view_task_board",
      object: "task",
      label: "My tasks",
      mode: "board",
      groupBy: "status",
      visibleFields: ["title", "dueAt", "assignee"],
      sort: [{ field: "dueAt", dir: "asc" }],
      filters: { op: "and", conditions: [] },
    },
    {
      id: "view_note_table",
      object: "note",
      label: "All notes",
      mode: "table",
      visibleFields: ["title", "author", "companyId", "personId"],
      sort: [{ field: "title", dir: "asc" }],
      filters: { op: "and", conditions: [] },
    },
  ]
}

// The canonical reverse-lookup relations (so a record's detail page shows its
// related people / opportunities / notes / tasks). Twenty-style.
function standardRelations(): RelationDef[] {
  const rel = (fromObject: string, fromField: string, toObject: string, toField: string): RelationDef => ({
    id: `rel_${fromObject}_${fromField}`,
    name: `${fromObject}_${fromField}`,
    cardinality: "oneToMany",
    fromObject,
    fromField,
    toObject,
    toField,
  })
  return [
    rel("company", "people", "person", "companyId"),
    rel("company", "opportunities", "opportunity", "companyId"),
    rel("company", "notes", "note", "companyId"),
    rel("company", "tasks", "task", "companyId"),
    rel("person", "opportunities", "opportunity", "pointOfContact"),
    rel("person", "notes", "note", "personId"),
    rel("person", "tasks", "task", "personId"),
    rel("opportunity", "notes", "note", "opportunityId"),
    rel("opportunity", "tasks", "task", "opportunityId"),
  ]
}

function newProject(input: { name?: string; icon?: string; currency?: string }): Project {
  const currency = (input.currency ?? "USD").toString().trim().toUpperCase() || "USD"
  const objects = standardObjects()
  // Stamp the project currency onto currency-typed fields.
  for (const o of objects) for (const f of o.fields) if (f.type === "currency") f.currencyCode = currency
  // One records bucket per object (company/person/opportunity/note/task + any custom).
  const records: Record<string, CrmRecord[]> = {}
  for (const o of objects) records[o.key] = []
  return {
    id: ridFor("proj"),
    name: (input.name ?? "New CRM").toString().trim() || "New CRM",
    icon: (input.icon ?? "crm").toString().trim() || "crm",
    createdAt: Date.now(),
    currency,
    activeObject: "opportunity",
    objects,
    records,
    relations: standardRelations(),
    views: defaultViews(),
    timeline: [],
  }
}

// Bring an EXISTING project up to the current standard model (idempotent). Adds
// any missing standard object (e.g. note/task on stores created before they
// existed), its records bucket + default view; ensures the opportunity pipeline
// carries Twenty's stages + the point-of-contact field; and backfills the
// canonical relations. Never touches existing records or custom objects/fields.
function ensureStandardModel(p: Project): void {
  const canonical = standardObjects()
  for (const o of p.objects) for (const f of o.fields) if (f.type === "currency" && !f.currencyCode) f.currencyCode = p.currency ?? "USD"
  for (const std of canonical) {
    let obj = p.objects.find((o) => o.key === std.key)
    if (!obj) {
      // Stamp currency on the freshly-added standard object.
      for (const f of std.fields) if (f.type === "currency") f.currencyCode = p.currency ?? "USD"
      p.objects.push(std)
      obj = std
    } else {
      // Backfill any missing standard fields onto an existing standard object.
      for (const f of std.fields) {
        if (!obj.fields.some((x) => x.key === f.key)) obj.fields.push({ ...f, order: obj.fields.length })
      }
      // Opportunity: ensure the full Twenty stage set (older stores only had new/won/lost).
      if (std.key === "opportunity") {
        const stage = obj.fields.find((f) => f.key === "stage")
        const stdStage = std.fields.find((f) => f.key === "stage")
        if (stage && stdStage && (stage.options?.length ?? 0) < (stdStage.options?.length ?? 0)) {
          stage.options = stdStage.options
        }
      }
    }
    if (!p.records[obj.key]) p.records[obj.key] = []
    if (!p.views.some((v) => v.object === obj.key)) {
      p.views.push({ id: ridFor("view"), object: obj.key, label: `All ${obj.label}`, mode: "table", visibleFields: [obj.titleField], sort: [{ field: obj.titleField, dir: "asc" }], filters: { op: "and", conditions: [] } })
    }
  }
  // Backfill canonical relations that are missing (by id).
  for (const r of standardRelations()) {
    if (!p.relations.some((x) => x.id === r.id) && p.objects.some((o) => o.key === r.fromObject) && p.objects.some((o) => o.key === r.toObject)) {
      p.relations.push(r)
    }
  }
}

// ── metaType → base type mapping (8 the renderer can draw) ──────────────────────

const BASE_TYPES = new Set<BaseFieldType>([
  "text",
  "textarea",
  "select",
  "currency",
  "date",
  "number",
  "boolean",
  "relation",
])

export function toBaseFieldType(metaType?: string): BaseFieldType {
  const t = (metaType ?? "").trim().toUpperCase()
  switch (t) {
    case "TEXT":
    case "FULL_NAME":
    case "EMAILS":
    case "PHONES":
    case "LINKS":
    case "ADDRESS":
    case "UUID":
    case "RAW_JSON":
      return "text"
    case "RICH_TEXT":
    case "ARRAY":
      return "textarea"
    case "SELECT":
      return "select"
    case "MULTI_SELECT":
      return "select"
    case "CURRENCY":
      return "currency"
    case "DATE":
    case "DATE_TIME":
      return "date"
    case "NUMBER":
    case "NUMERIC":
    case "RATING":
    case "FORMULA":
      return "number"
    case "BOOLEAN":
      return "boolean"
    case "RELATION":
      return "relation"
    default:
      return "text"
  }
}

// Normalize a requested type string (either a base type or a richer metaType)
// into { type, metaType }.
function resolveFieldType(typeInput?: string, metaTypeInput?: string): { type: BaseFieldType; metaType?: string } {
  const rawMeta = (metaTypeInput ?? "").trim()
  const rawType = (typeInput ?? "").trim()
  // If a metaType is given explicitly, honor it (map down for `type`).
  if (rawMeta) return { type: toBaseFieldType(rawMeta), metaType: rawMeta.toUpperCase() }
  // If `type` is already one of the 8 base types, use it directly.
  if (BASE_TYPES.has(rawType.toLowerCase() as BaseFieldType)) {
    return { type: rawType.toLowerCase() as BaseFieldType }
  }
  // Otherwise treat the provided `type` as a richer metaType (e.g. "rating").
  if (rawType) return { type: toBaseFieldType(rawType), metaType: rawType.toUpperCase() }
  return { type: "text" }
}

// ── value coercion ─────────────────────────────────────────────────────────────

export function coerce(field: FieldDef, value: unknown): unknown {
  if (value === undefined || value === null || value === "") {
    return field.default ?? (field.type === "boolean" ? false : undefined)
  }
  switch (field.type) {
    case "number":
    case "currency": {
      const n = typeof value === "number" ? value : Number(String(value).replace(/[^0-9.+-]/g, ""))
      return Number.isFinite(n) ? n : undefined
    }
    case "boolean": {
      if (typeof value === "boolean") return value
      const v = String(value).trim().toLowerCase()
      return v === "true" || v === "yes" || v === "1" || v === "on"
    }
    case "select": {
      const v = String(value).trim()
      const opts = field.options ?? []
      const byValue = opts.find((o) => o.value.toLowerCase() === v.toLowerCase())
      if (byValue) return byValue.value
      const byLabel = opts.find((o) => o.label.toLowerCase() === v.toLowerCase())
      return byLabel ? byLabel.value : v
    }
    case "date": {
      const s = String(value).trim()
      return s // store as the provided ISO-ish string; renderer parses it
    }
    case "relation":
      return value // a record id (string) or string[] for *toMany
    default:
      return String(value)
  }
}

// ── formula evaluator (tiny + SAFE — never eval()/new Function) ─────────────────
//
// Grammar: numbers, identifiers (sibling field keys → their numeric value),
// the operators + - * / and parentheses. Anything else → undefined (rejected).

type Token = { t: "num"; v: number } | { t: "id"; v: string } | { t: "op"; v: string }

function tokenizeFormula(src: string): Token[] | undefined {
  const tokens: Token[] = []
  let i = 0
  while (i < src.length) {
    const ch = src[i]!
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if ("+-*/()".includes(ch)) {
      tokens.push({ t: "op", v: ch })
      i++
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let j = i + 1
      while (j < src.length && /[0-9.]/.test(src[j]!)) j++
      const num = Number(src.slice(i, j))
      if (!Number.isFinite(num)) return undefined
      tokens.push({ t: "num", v: num })
      i = j
      continue
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i + 1
      while (j < src.length && /[a-zA-Z0-9_]/.test(src[j]!)) j++
      tokens.push({ t: "id", v: src.slice(i, j) })
      i = j
      continue
    }
    return undefined // any other token rejects the whole formula
  }
  return tokens
}

// Recursive-descent: expr = term (('+'|'-') term)*; term = factor (('*'|'/') factor)*;
// factor = num | id | '(' expr ')'.
function evalTokens(tokens: Token[], values: Record<string, number>): number | undefined {
  let pos = 0
  const peek = () => tokens[pos]
  const eat = () => tokens[pos++]

  function parseExpr(): number | undefined {
    let left = parseTerm()
    if (left === undefined) return undefined
    while (peek()?.t === "op" && (peek()!.v === "+" || peek()!.v === "-")) {
      const op = eat()!.v
      const right = parseTerm()
      if (right === undefined) return undefined
      left = op === "+" ? left + right : left - right
    }
    return left
  }
  function parseTerm(): number | undefined {
    let left = parseFactor()
    if (left === undefined) return undefined
    while (peek()?.t === "op" && (peek()!.v === "*" || peek()!.v === "/")) {
      const op = eat()!.v
      const right = parseFactor()
      if (right === undefined) return undefined
      left = op === "*" ? left * right : right === 0 ? 0 : left / right
    }
    return left
  }
  function parseFactor(): number | undefined {
    const tok = peek()
    if (!tok) return undefined
    if (tok.t === "num") {
      eat()
      return tok.v
    }
    if (tok.t === "id") {
      eat()
      return values[tok.v] ?? 0
    }
    if (tok.t === "op" && tok.v === "(") {
      eat()
      const inner = parseExpr()
      if (inner === undefined) return undefined
      if (peek()?.t === "op" && peek()!.v === ")") eat()
      else return undefined
      return inner
    }
    if (tok.t === "op" && (tok.v === "-" || tok.v === "+")) {
      eat()
      const f = parseFactor()
      if (f === undefined) return undefined
      return tok.v === "-" ? -f : f
    }
    return undefined
  }

  const out = parseExpr()
  return pos === tokens.length ? out : undefined
}

export function evalFormula(formula: string, record: CrmRecord, fields: FieldDef[]): number | undefined {
  const tokens = tokenizeFormula(formula)
  if (!tokens) return undefined
  const values: Record<string, number> = {}
  for (const f of fields) {
    const raw = record[f.key]
    const n = typeof raw === "number" ? raw : Number(raw)
    values[f.key] = Number.isFinite(n) ? n : 0
  }
  return evalTokens(tokens, values)
}

// ── title + relation joins + formula computation ───────────────────────────────

export function computeTitle(row: CrmRecord, object: CrmObjectDef): string {
  const titleField = object.titleField || "name"
  const raw = row[titleField]
  if (raw !== undefined && raw !== null && String(raw).trim()) return String(raw)
  return String(row.id ?? object.singular)
}

// Resolve relation field ids → the related record's title (for display) and
// compute any FORMULA fields. Returns a NEW row (does not mutate the store).
export function joinAndCompute(row: CrmRecord, object: CrmObjectDef, project: Project): CrmRecord {
  const out: CrmRecord = { ...row }
  for (const f of object.fields) {
    if (f.type === "relation") {
      const targetKey = f.relation?.targetObject ?? f.object
      const target = getObject(project, targetKey)
      const refs = project.records[targetKey ?? ""] ?? []
      const id = row[f.key]
      if (Array.isArray(id)) {
        out[`${f.key}__titles`] = id
          .map((rid) => {
            const rec = refs.find((r) => r.id === rid)
            return rec && target ? computeTitle(rec, target) : String(rid)
          })
          .filter(Boolean)
      } else if (id && target) {
        const rec = refs.find((r) => r.id === id)
        if (rec) out[`${f.key}__title`] = computeTitle(rec, target)
      }
    }
    if (f.metaType === "FORMULA" && f.formula) {
      out[f.key] = evalFormula(f.formula, row, object.fields)
    }
  }
  out.title = computeTitle(row, object)
  return out
}

// ── filters / sort / query ─────────────────────────────────────────────────────

function evalCondition(row: CrmRecord, c: FilterCondition): boolean {
  const left = row[c.field]
  const right = c.value
  const ls = left === undefined || left === null ? "" : String(left)
  const rs = right === undefined || right === null ? "" : String(right)
  const ln = Number(left)
  const rn = Number(right)
  switch (c.operator) {
    case "is":
      return ls.toLowerCase() === rs.toLowerCase()
    case "is_not":
      return ls.toLowerCase() !== rs.toLowerCase()
    case "contains":
      return ls.toLowerCase().includes(rs.toLowerCase())
    case "does_not_contain":
      return !ls.toLowerCase().includes(rs.toLowerCase())
    case "starts_with":
      return ls.toLowerCase().startsWith(rs.toLowerCase())
    case "ends_with":
      return ls.toLowerCase().endsWith(rs.toLowerCase())
    case "is_empty":
      return ls === ""
    case "is_not_empty":
      return ls !== ""
    case "gt":
      return ln > rn
    case "lt":
      return ln < rn
    case "gte":
      return ln >= rn
    case "lte":
      return ln <= rn
    case "is_before":
      return Date.parse(ls) < Date.parse(rs)
    case "is_after":
      return Date.parse(ls) > Date.parse(rs)
    case "includes":
      return Array.isArray(left) && left.map(String).includes(rs)
    case "excludes":
      return !(Array.isArray(left) && left.map(String).includes(rs))
    case "is_one_of": {
      const set = Array.isArray(right) ? right.map(String) : rs.split(",").map((s) => s.trim())
      return set.includes(ls)
    }
    default:
      return true
  }
}

export function applyFilters(rows: CrmRecord[], tree?: FilterGroup): CrmRecord[] {
  if (!tree || !tree.conditions?.length) return rows
  const test = (row: CrmRecord, group: FilterGroup): boolean => {
    const results = group.conditions.map((c) =>
      "op" in c ? test(row, c as FilterGroup) : evalCondition(row, c as FilterCondition),
    )
    return group.op === "or" ? results.some(Boolean) : results.every(Boolean)
  }
  return rows.filter((row) => test(row, tree))
}

export function applySort(rows: CrmRecord[], sort?: SortSpec[]): CrmRecord[] {
  if (!sort?.length) return rows
  const out = rows.slice()
  out.sort((a, b) => {
    for (const s of sort) {
      const av = a[s.field]
      const bv = b[s.field]
      let cmp: number
      const an = Number(av)
      const bn = Number(bv)
      if (Number.isFinite(an) && Number.isFinite(bn)) cmp = an - bn
      else cmp = String(av ?? "").localeCompare(String(bv ?? ""))
      if (cmp !== 0) return s.dir === "desc" ? -cmp : cmp
    }
    return 0
  })
  return out
}

export function applyQuery(rows: CrmRecord[], object: CrmObjectDef, q?: string): CrmRecord[] {
  const query = (q ?? "").trim().toLowerCase()
  if (!query) return rows
  const textFields = object.fields.filter((f) => f.type === "text" || f.type === "textarea" || f.type === "select")
  return rows.filter((row) => {
    if (String(row.title ?? "").toLowerCase().includes(query)) return true
    return textFields.some((f) => String(row[f.key] ?? "").toLowerCase().includes(query))
  })
}

// ── input parsing helpers ──────────────────────────────────────────────────────

function asString(v: unknown): string {
  return v === undefined || v === null ? "" : String(v)
}
function asBool(v: unknown): boolean | undefined {
  if (typeof v === "boolean") return v
  if (v === undefined || v === null || v === "") return undefined
  const s = String(v).trim().toLowerCase()
  if (s === "true" || s === "yes" || s === "1") return true
  if (s === "false" || s === "no" || s === "0") return false
  return undefined
}
function normalizeCurrency(v: unknown, fallback = "USD"): string {
  const value = asString(v).trim().toUpperCase().replace(/[^A-Z]/g, "")
  return value.length === 3 ? value : fallback
}
function projectCurrency(p?: Project): string {
  return normalizeCurrency(
    p ? getObject(p, "opportunity")?.fields.find((f) => f.key === "amount" && f.type === "currency")?.currencyCode : undefined,
    normalizeCurrency(p?.currency, "USD"),
  )
}

// options can be JSON ([{label,value}] or ["a","b"]) OR a CSV "Label:value, Lbl2".
function parseOptions(input: unknown): SelectOption[] | undefined {
  if (input === undefined || input === null || input === "") return undefined
  if (Array.isArray(input)) {
    return input.map((o) =>
      typeof o === "string"
        ? { label: o, value: o.toLowerCase().replace(/\s+/g, "_") }
        : { label: String(o.label ?? o.value), value: String(o.value ?? o.label).toLowerCase() },
    )
  }
  const s = String(input).trim()
  try {
    const arr = JSON.parse(s)
    if (Array.isArray(arr)) return parseOptions(arr)
  } catch {
    /* not JSON — CSV */
  }
  return s
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [label, value] = part.split(":").map((x) => x.trim())
      return { label: label!, value: (value || label!).toLowerCase().replace(/\s+/g, "_") }
    })
}

// values may be a JSON string, an object, or absent (then read named inputs).
function parseValues(input: { values?: unknown } & Record<string, unknown>, object: CrmObjectDef): Record<string, unknown> {
  let values: Record<string, unknown> = {}
  if (input.values !== undefined) {
    if (typeof input.values === "string") {
      try {
        values = JSON.parse(input.values)
      } catch {
        values = {}
      }
    } else if (typeof input.values === "object" && input.values) {
      values = input.values as Record<string, unknown>
    }
  }
  // Also accept named inputs matching field keys (e.g. add_record passing name).
  for (const f of object.fields) {
    if (values[f.key] === undefined && input[f.key] !== undefined) values[f.key] = input[f.key]
  }
  // Normalize value keys to the object's real field keys, tolerating a
  // mismatched case OR a human label (e.g. "Health" maps to field key "health",
  // "Close date" to "closeDate"). Makes natural-language values robust.
  const byKeyLower = new Map(object.fields.map((f) => [f.key.toLowerCase(), f.key]))
  const byLabelLower = new Map(object.fields.map((f) => [f.label.toLowerCase(), f.key]))
  const normalized: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(values)) {
    const real = byKeyLower.get(k.toLowerCase()) ?? byLabelLower.get(k.toLowerCase()) ?? k
    if (normalized[real] === undefined) normalized[real] = v
  }
  // Convenience: a `company` name string for a relation to company.
  if (input.company !== undefined && normalized.companyId === undefined) normalized.company = input.company
  return normalized
}

function parseSort(input: unknown): SortSpec[] | undefined {
  if (input === undefined || input === null || input === "") return undefined
  if (Array.isArray(input)) return input as SortSpec[]
  const s = String(input).trim()
  try {
    const arr = JSON.parse(s)
    if (Array.isArray(arr)) return arr as SortSpec[]
  } catch {
    /* CSV: "amount:desc, name:asc" */
  }
  return s
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [field, dir] = p.split(":").map((x) => x.trim())
      return { field: field!, dir: (dir === "desc" ? "desc" : "asc") as "asc" | "desc" }
    })
}

function parseFilters(input: unknown): FilterGroup | undefined {
  if (input === undefined || input === null || input === "") return undefined
  if (typeof input === "object") return input as FilterGroup
  try {
    const obj = JSON.parse(String(input))
    if (obj && typeof obj === "object") {
      // Accept a bare array of conditions too.
      if (Array.isArray(obj)) return { op: "and", conditions: obj }
      return obj as FilterGroup
    }
  } catch {
    /* ignore */
  }
  return undefined
}

function parseList(input: unknown): string[] | undefined {
  if (input === undefined || input === null || input === "") return undefined
  if (Array.isArray(input)) return input.map(String)
  const s = String(input).trim()
  try {
    const arr = JSON.parse(s)
    if (Array.isArray(arr)) return arr.map(String)
  } catch {
    /* CSV */
  }
  return s.split(",").map((x) => x.trim()).filter(Boolean)
}

function timeline(project: Project, object: string, recordId: string, kind: string, title: string) {
  project.timeline.unshift({ id: ridFor("t"), object, recordId, kind, title, at: Date.now() })
  if (project.timeline.length > 500) project.timeline.length = 500
}

// ── record write core (required + unique + relation-on-the-fly) ────────────────

function resolveCompanyByName(project: Project, name: string): string | undefined {
  const trimmed = name.trim()
  if (!trimmed) return undefined
  const company = getObject(project, "company")
  if (!company) return undefined
  const bucket = ensureRecordsBucket(project, "company")
  const existing = bucket.find((r) => String(r.name ?? "").toLowerCase() === trimmed.toLowerCase())
  if (existing) return existing.id
  const now = Date.now()
  const rec: CrmRecord = { id: ridFor("co"), object: "company", name: trimmed, createdAt: now, updatedAt: now }
  bucket.push(rec)
  timeline(project, "company", rec.id, "record.created", `Created ${trimmed}`)
  return rec.id
}

function buildRecord(
  project: Project,
  object: CrmObjectDef,
  values: Record<string, unknown>,
): { ok: true; record: CrmRecord } | { ok: false; error: string } {
  const now = Date.now()
  const record: CrmRecord = { id: ridFor(object.key.slice(0, 2) || "rec"), object: object.key, createdAt: now, updatedAt: now }

  // On-the-fly related company creation from a `company` NAME convenience input.
  if (values.company !== undefined && getObject(project, "company")) {
    const companyField = object.fields.find((f) => f.type === "relation" && (f.relation?.targetObject ?? f.object) === "company")
    if (companyField) {
      const id = resolveCompanyByName(project, asString(values.company))
      if (id) values[companyField.key] = id
    }
  }

  for (const f of object.fields) {
    if (f.metaType === "FORMULA" || f.readOnly) continue // never stored
    let value = values[f.key]
    // A relation field given a NAME (not an id) for company → create/find it.
    if (f.type === "relation" && typeof value === "string" && value && !value.includes("_")) {
      const target = f.relation?.targetObject ?? f.object
      if (target === "company") value = resolveCompanyByName(project, value)
    }
    const coerced = coerce(f, value)
    if (coerced !== undefined) record[f.key] = coerced
  }

  // Required + unique enforcement.
  for (const f of object.fields) {
    if (f.required && (record[f.key] === undefined || record[f.key] === "")) {
      return { ok: false, error: `Missing required field "${f.label}".` }
    }
    if (f.unique && record[f.key] !== undefined) {
      const dupe = ensureRecordsBucket(project, object.key).some(
        (r) => String(r[f.key] ?? "").toLowerCase() === String(record[f.key]).toLowerCase(),
      )
      if (dupe) return { ok: false, error: `A ${object.singular} with ${f.label} "${record[f.key]}" already exists.` }
    }
  }
  return { ok: true, record }
}

// ════════════════════════════════════════════════════════════════════════════
//  PUBLIC TOOL API (each scripts/*.ts wrapper calls one of these)
// ════════════════════════════════════════════════════════════════════════════

// ── projects ──

export async function listProjects() {
  const s = await loadStore()
  return s.projects.map((p) => ({
    id: p.id,
    name: p.name,
    icon: p.icon ?? "crm",
    currency: projectCurrency(p),
    createdAt: p.createdAt,
    active: p.id === s.activeProjectId,
    status: p.id === s.activeProjectId ? "active" : "",
    objectCount: p.objects.filter((o) => o.active).length,
  }))
}

export async function createProject(input: { name?: string; icon?: string; currency?: string }) {
  return mutate((s) => {
    const project = newProject(input)
    s.projects.push(project)
    s.activeProjectId = project.id
    return { ok: true, project: { id: project.id, name: project.name, active: true } }
  })
}

export async function switchProject(projectId: string) {
  return mutate((s) => {
    if (!projectId || !s.projects.some((p) => p.id === projectId)) {
      return { ok: false, error: `No project "${projectId}".` }
    }
    s.activeProjectId = projectId
    const p = activeProject(s)
    return { ok: true, activeProjectId: projectId, name: p.name }
  })
}

// ── objects ──

export async function listObjects() {
  const s = await loadStore()
  const p = activeProject(s)
  return p.objects.map((o) => ({
    key: o.key,
    label: o.label,
    singular: o.singular,
    icon: o.icon ?? "crm",
    isStandard: o.isStandard ?? false,
    active: o.active,
    fieldCount: o.fields.length,
    recordCount: (p.records[o.key] ?? []).length,
    isActiveObject: p.activeObject === o.key,
  }))
}

export async function createObject(input: { label?: string; singular?: string; icon?: string; titleField?: string }) {
  return mutate((s) => {
    const p = activeProject(s)
    const label = asString(input.label).trim()
    const singular = asString(input.singular).trim() || label.replace(/s$/, "")
    if (!label || !singular) return { ok: false, error: "label and singular are required." }
    const key = singular.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || ridFor("obj")
    if (getObject(p, key)) return { ok: false, error: `An object "${key}" already exists.` }
    const titleField = asString(input.titleField).trim() || "name"
    const object: CrmObjectDef = {
      key,
      label,
      singular,
      icon: asString(input.icon).trim() || "crm",
      isStandard: false,
      active: true,
      titleField,
      fields: [{ key: titleField, label: "Name", type: "text", required: true, order: 0 }],
    }
    p.objects.push(object)
    p.records[key] = []
    p.views.push({
      id: ridFor("view"),
      object: key,
      label: `All ${label}`,
      mode: "table",
      visibleFields: [titleField],
      sort: [{ field: titleField, dir: "asc" }],
      filters: { op: "and", conditions: [] },
    })
    return { ok: true, object: { key, label, singular } }
  })
}

export async function setObjectActive(input: { object?: string; active?: boolean; makeActive?: boolean }) {
  return mutate((s) => {
    const p = activeProject(s)
    const o = getObject(p, asString(input.object))
    if (!o) return { ok: false, error: `No object "${input.object}".` }
    const active = asBool(input.active)
    if (active !== undefined) o.active = active
    if (asBool(input.makeActive)) p.activeObject = o.key
    return { ok: true, object: o.key, active: o.active, isActiveObject: p.activeObject === o.key }
  })
}

// ── fields ──

export async function addField(input: Record<string, unknown>) {
  return mutate((s) => {
    const p = activeProject(s)
    const o = getObject(p, asString(input.object))
    if (!o) return { ok: false, error: `No object "${input.object}".` }
    const label = asString(input.label).trim()
    if (!label) return { ok: false, error: "label is required." }
    const key = asString(input.key).trim() || label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")
    if (o.fields.some((f) => f.key === key)) return { ok: false, error: `Field "${key}" already exists on ${o.singular}.` }

    const { type, metaType } = resolveFieldType(asString(input.type), asString(input.metaType))
    const field: FieldDef = {
      key,
      label,
      type,
      order: o.fields.length,
      ...(metaType ? { metaType } : {}),
    }
    if (type === "currency") field.currencyCode = normalizeCurrency(input.currencyCode, p.currency ?? "USD")
    const options = parseOptions(input.options)
    if (options && (type === "select")) field.options = options
    const required = asBool(input.required)
    if (required) field.required = true
    const unique = asBool(input.unique)
    if (unique) field.unique = true
    const formula = asString(input.formula).trim()
    if (formula) {
      field.formula = formula
      field.metaType = "FORMULA"
      field.type = "number"
      field.readOnly = true
    }
    const relationTo = asString(input.relationTo).trim()
    if (relationTo && getObject(p, relationTo)) {
      field.type = "relation"
      field.object = relationTo
      field.relation = { cardinality: "manyToOne", targetObject: relationTo }
    }
    if (input.default !== undefined && input.default !== "") field.default = input.default
    o.fields.push(field)
    return { ok: true, field: { key: field.key, label: field.label, type: field.type, metaType: field.metaType } }
  })
}

export async function editField(input: Record<string, unknown>) {
  return mutate((s) => {
    const p = activeProject(s)
    const o = getObject(p, asString(input.object))
    if (!o) return { ok: false, error: `No object "${input.object}".` }
    const f = resolveField(o, asString(input.key))
    if (!f) return { ok: false, error: `No field "${input.key}" on ${o.singular}.` }
    if (input.label !== undefined && asString(input.label).trim()) f.label = asString(input.label).trim()
    const options = parseOptions(input.options)
    if (options) f.options = options
    const required = asBool(input.required)
    if (required !== undefined) f.required = required
    if (input.order !== undefined && input.order !== "") {
      const ord = Number(input.order)
      if (Number.isFinite(ord)) f.order = ord
    }
    if (input.default !== undefined && input.default !== "") f.default = input.default
    const formula = asString(input.formula).trim()
    if (formula) {
      f.formula = formula
      f.metaType = "FORMULA"
      f.type = "number"
      f.readOnly = true
    }
    // Change the field's render type (e.g. text → select) and re-coerce existing
    // record values into the new type. Skip when this is a formula field.
    const typeInput = asString(input.type).trim() || asString(input.metaType).trim()
    if (typeInput && !formula) {
      const resolved = resolveFieldType(asString(input.type), asString(input.metaType))
      f.type = resolved.type
      if (resolved.metaType) f.metaType = resolved.metaType
      if (resolved.type === "currency") f.currencyCode = normalizeCurrency(input.currencyCode ?? f.currencyCode, p.currency ?? "USD")
      for (const r of ensureRecordsBucket(p, o.key)) {
        if (r[f.key] !== undefined) r[f.key] = coerce(f, r[f.key])
      }
    }
    if (input.currencyCode !== undefined && f.type === "currency") {
      f.currencyCode = normalizeCurrency(input.currencyCode, p.currency ?? "USD")
    }
    if (o.key === "opportunity" && f.key === "amount" && f.currencyCode) p.currency = f.currencyCode
    // Rename the field key, migrating every record's value and the title-field ref.
    const newKey = asString(input.newKey).trim()
    if (newKey && newKey !== f.key) {
      if (o.fields.some((x) => x.key === newKey)) return { ok: false, error: `Field "${newKey}" already exists on ${o.singular}.` }
      const old = f.key
      for (const r of ensureRecordsBucket(p, o.key)) {
        if (r[old] !== undefined) {
          r[newKey] = r[old]
          delete r[old]
        }
      }
      if (o.titleField === old) o.titleField = newKey
      f.key = newKey
    }
    o.fields.sort((a, b) => a.order - b.order)
    return { ok: true, field: { key: f.key, label: f.label, type: f.type } }
  })
}

export async function removeField(input: { object?: string; key?: string }) {
  return mutate((s) => {
    const p = activeProject(s)
    const o = getObject(p, asString(input.object))
    if (!o) return { ok: false, error: `No object "${input.object}".` }
    const target = resolveField(o, asString(input.key))
    if (!target) return { ok: false, error: `No field "${input.key}".` }
    const key = target.key
    if (key === o.titleField) return { ok: false, error: `Cannot remove the title field "${key}".` }
    o.fields = o.fields.filter((f) => f.key !== key)
    // Strip its values from existing records.
    for (const rec of ensureRecordsBucket(p, o.key)) delete rec[key]
    return { ok: true, removed: key }
  })
}

// ── stages (ergonomic pipeline/select-option management) ──
// Add / rename / remove / reorder the OPTIONS of a select field (a "stage" or
// "status" pipeline) WITHOUT wiping the rest, migrating existing records when a
// value is renamed or removed. Also sets the data-driven won/lost terminal sets.
// Defaults to the opportunity "stage" field. This is the safe alternative to
// edit_field(options=…), which replaces the whole option list at once.
export async function manageStages(input: Record<string, unknown>) {
  return mutate((s) => {
    const p = activeProject(s)
    const objectKey = asString(input.object).trim() || "opportunity"
    const o = getObject(p, objectKey)
    if (!o) return { ok: false, error: `No object "${objectKey}".` }
    const fieldRef =
      asString(input.field).trim() || (o.key === "opportunity" ? "stage" : o.fields.find((f) => f.type === "select")?.key ?? "stage")
    const f = resolveField(o, fieldRef)
    if (!f || f.type !== "select") return { ok: false, error: `No select field "${fieldRef}" on ${o.singular}.` }
    f.options = f.options ?? []
    const recs = ensureRecordsBucket(p, o.key)
    const slug = (v: string) => v.trim().toLowerCase().replace(/\s+/g, "_")
    const action = asString(input.action).trim().toLowerCase() || "add"

    if (action === "add") {
      const label = asString(input.label).trim() || asString(input.value).trim()
      if (!label) return { ok: false, error: "label or value is required to add a stage." }
      const value = slug(asString(input.value).trim() || label)
      if (f.options.some((opt) => opt.value === value)) return { ok: false, error: `Stage "${value}" already exists.` }
      const beforeVal = asString(input.before).trim() ? slug(asString(input.before)) : ""
      const idx = beforeVal ? f.options.findIndex((x) => x.value === beforeVal) : -1
      if (idx >= 0) f.options.splice(idx, 0, { label, value })
      else f.options.push({ label, value })
    } else if (action === "rename") {
      const value = slug(asString(input.value))
      const opt = f.options.find((x) => x.value === value)
      if (!opt) return { ok: false, error: `No stage "${value}".` }
      if (asString(input.label).trim()) opt.label = asString(input.label).trim()
      const nv = asString(input.newValue).trim() ? slug(asString(input.newValue)) : ""
      if (nv && nv !== value) {
        if (f.options.some((x) => x.value === nv)) return { ok: false, error: `Stage "${nv}" already exists.` }
        opt.value = nv
        for (const r of recs) if (r[f.key] === value) r[f.key] = nv
        if (f.default === value) f.default = nv
        if (f.wonValues) f.wonValues = f.wonValues.map((v) => (v === value ? nv : v))
        if (f.lostValues) f.lostValues = f.lostValues.map((v) => (v === value ? nv : v))
      }
    } else if (action === "remove") {
      const value = slug(asString(input.value))
      if (!f.options.some((x) => x.value === value)) return { ok: false, error: `No stage "${value}".` }
      const reassign = asString(input.reassignTo).trim() ? slug(asString(input.reassignTo)) : ""
      f.options = f.options.filter((x) => x.value !== value)
      for (const r of recs) if (r[f.key] === value) r[f.key] = reassign || undefined
      if (f.default === value) f.default = f.options[0]?.value
      f.wonValues = f.wonValues?.filter((v) => v !== value)
      f.lostValues = f.lostValues?.filter((v) => v !== value)
    } else if (action === "reorder") {
      const want = (parseList(input.order) ?? []).map(slug)
      const byValue = new Map(f.options.map((x) => [x.value, x]))
      const next = want.map((v) => byValue.get(v)).filter((x): x is SelectOption => Boolean(x))
      for (const opt of f.options) if (!next.includes(opt)) next.push(opt) // keep any not listed
      f.options = next
    } else if (action === "set_terminal" || action === "terminal") {
      const won = parseList(input.won)
      const lost = parseList(input.lost)
      if (won) f.wonValues = won.map(slug)
      if (lost) f.lostValues = lost.map(slug)
    } else {
      return { ok: false, error: `Unknown action "${action}". Use add | rename | remove | reorder | set_terminal.` }
    }
    return { ok: true, object: o.key, field: f.key, stages: f.options, wonValues: f.wonValues, lostValues: f.lostValues }
  })
}

// ── records (read) ──

function rowsForObject(p: Project, object: CrmObjectDef): CrmRecord[] {
  return (p.records[object.key] ?? []).map((row) => joinAndCompute(row, object, p))
}

export async function listRecords(input: { object?: string; viewId?: string; query?: string; filters?: string; sort?: string }) {
  const s = await loadStore()
  const p = activeProject(s)
  const view = getView(p, asString(input.viewId))
  const objectKey = asString(input.object) || view?.object || p.activeObject || p.objects[0]?.key
  const object = getObject(p, objectKey)
  if (!object) return []
  let rows = rowsForObject(p, object)
  const filters = parseFilters(input.filters) ?? view?.filters
  rows = applyFilters(rows, filters)
  rows = applyQuery(rows, object, input.query)
  const sort = parseSort(input.sort) ?? view?.sort
  rows = applySort(rows, sort)
  return rows
}

export async function getRecord(input: { object?: string; id?: string }) {
  const s = await loadStore()
  const p = activeProject(s)
  const id = asString(input.id)
  // Find by id across objects if `object` is not given.
  let object = getObject(p, asString(input.object))
  let raw: CrmRecord | undefined
  if (object) raw = (p.records[object.key] ?? []).find((r) => r.id === id)
  if (!raw) {
    for (const o of p.objects) {
      const found = (p.records[o.key] ?? []).find((r) => r.id === id)
      if (found) {
        object = o
        raw = found
        break
      }
    }
  }
  if (!object || !raw) return { ok: false, error: `No record "${id}".` }
  const record = joinAndCompute(raw, object, p)
  // Reverse-lookup related records (e.g. a company's people/opportunities).
  const related: Record<string, CrmRecord[]> = {}
  for (const rel of p.relations) {
    if (rel.fromObject === object.key) {
      const child = getObject(p, rel.toObject)
      if (!child) continue
      related[rel.fromField] = (p.records[rel.toObject] ?? [])
        .filter((r) => r[rel.toField] === id)
        .map((r) => joinAndCompute(r, child, p))
    }
  }
  const tl = p.timeline.filter((t) => t.recordId === id)
  return { ok: true, record, related, timeline: tl }
}

// ── records (write) ──

export async function addRecord(input: { object?: string; values?: string } & Record<string, unknown>) {
  return mutate((s) => {
    const p = activeProject(s)
    const object = getObject(p, asString(input.object))
    if (!object) return { ok: false, error: `No object "${input.object}".` }
    const values = parseValues(input, object)
    const built = buildRecord(p, object, values)
    if (!built.ok) return built
    ensureRecordsBucket(p, object.key).push(built.record)
    timeline(p, object.key, built.record.id, "record.created", `Created ${computeTitle(built.record, object)}`)
    return { ok: true, record: joinAndCompute(built.record, object, p) }
  })
}

export async function updateRecord(input: { object?: string; id?: string; values?: string } & Record<string, unknown>) {
  return mutate((s) => {
    const p = activeProject(s)
    const object = getObject(p, asString(input.object))
    if (!object) return { ok: false, error: `No object "${input.object}".` }
    const id = asString(input.id)
    const rec = ensureRecordsBucket(p, object.key).find((r) => r.id === id)
    if (!rec) return { ok: false, error: `No ${object.singular} "${id}".` }
    const values = parseValues(input, object)
    for (const f of object.fields) {
      if (f.metaType === "FORMULA" || f.readOnly) continue
      if (values[f.key] === undefined) continue
      let value = values[f.key]
      if (f.type === "relation" && typeof value === "string" && value && !value.includes("_")) {
        const target = f.relation?.targetObject ?? f.object
        if (target === "company") value = resolveCompanyByName(p, value)
      }
      // unique re-check (excluding self)
      if (f.unique) {
        const coerced = coerce(f, value)
        const dupe = ensureRecordsBucket(p, object.key).some(
          (r) => r.id !== id && String(r[f.key] ?? "").toLowerCase() === String(coerced).toLowerCase(),
        )
        if (dupe) return { ok: false, error: `A ${object.singular} with ${f.label} "${coerced}" already exists.` }
      }
      const coerced = coerce(f, value)
      if (coerced === undefined) delete rec[f.key]
      else rec[f.key] = coerced
    }
    rec.updatedAt = Date.now()
    timeline(p, object.key, id, "record.updated", `Updated ${computeTitle(rec, object)}`)
    return { ok: true, record: joinAndCompute(rec, object, p) }
  })
}

export async function deleteRecord(input: { object?: string; id?: string }) {
  return mutate((s) => {
    const p = activeProject(s)
    const object = getObject(p, asString(input.object))
    if (!object) return { ok: false, error: `No object "${input.object}".` }
    const id = asString(input.id)
    const bucket = ensureRecordsBucket(p, object.key)
    const idx = bucket.findIndex((r) => r.id === id)
    if (idx < 0) return { ok: false, error: `No ${object.singular} "${id}".` }
    bucket.splice(idx, 1)
    // Referential integrity: clear inbound relation refs pointing at this id.
    for (const o of p.objects) {
      const relFields = o.fields.filter((f) => f.type === "relation")
      if (!relFields.length) continue
      for (const r of p.records[o.key] ?? []) {
        for (const f of relFields) {
          if (r[f.key] === id) delete r[f.key]
          else if (Array.isArray(r[f.key])) r[f.key] = (r[f.key] as string[]).filter((x) => x !== id)
        }
      }
    }
    p.timeline = p.timeline.filter((t) => t.recordId !== id)
    return { ok: true, deleted: id }
  })
}

// ── views ──

export async function createView(input: Record<string, unknown>) {
  return mutate((s) => {
    const p = activeProject(s)
    const object = getObject(p, asString(input.object))
    if (!object) return { ok: false, error: `No object "${input.object}".` }
    const label = asString(input.label).trim() || `${object.label} view`
    const mode = asString(input.mode).toLowerCase() === "board" ? "board" : "table"
    const id = asString(input.id).trim() || ridFor("view")
    const view: ViewDef = {
      id,
      object: object.key,
      label,
      mode,
      ...(input.groupBy ? { groupBy: asString(input.groupBy) } : {}),
      ...(parseList(input.visibleFields) ? { visibleFields: parseList(input.visibleFields) } : {}),
      ...(parseSort(input.sort) ? { sort: parseSort(input.sort) } : {}),
      filters: parseFilters(input.filters) ?? { op: "and", conditions: [] },
    }
    if (mode === "board" && !view.groupBy) {
      // Default board grouping = the first select field (e.g. stage).
      const sel = object.fields.find((f) => f.type === "select")
      if (sel) view.groupBy = sel.key
    }
    const existingIdx = p.views.findIndex((v) => v.id === id)
    if (existingIdx >= 0) p.views[existingIdx] = view
    else p.views.push(view)
    return { ok: true, view }
  })
}

export async function setFilter(input: { viewId?: string; filters?: string; sort?: string }) {
  return mutate((s) => {
    const p = activeProject(s)
    const view = getView(p, asString(input.viewId))
    if (!view) return { ok: false, error: `No view "${input.viewId}".` }
    const filters = parseFilters(input.filters)
    if (filters) view.filters = filters
    const sort = parseSort(input.sort)
    if (sort) view.sort = sort
    return { ok: true, view }
  })
}

// ── search ──

export async function search(query: string) {
  const s = await loadStore()
  const p = activeProject(s)
  const q = (query ?? "").trim().toLowerCase()
  if (!q) return { query, groups: [] as unknown[] }
  const groups = p.objects
    .filter((o) => o.active)
    .map((o) => {
      const rows = rowsForObject(p, o)
      const hits = applyQuery(rows, o, q).slice(0, 20)
      return {
        object: o.key,
        label: o.label,
        results: hits.map((r) => ({
          object: o.key,
          id: r.id,
          title: String(r.title ?? ""),
          snippet: o.fields
            .filter((f) => f.type === "text" || f.type === "select")
            .map((f) => (r[f.key] ? `${f.label}: ${r[f.key]}` : ""))
            .filter(Boolean)
            .slice(0, 2)
            .join("  •  "),
        })),
      }
    })
    .filter((g) => g.results.length)
  return { query, groups }
}

// ── import / export ──

export async function importRecords(input: { object?: string; data?: string; mapping?: string; dedupeOn?: string }) {
  const text = asString(input.data).trim()
  if (!text) return { ok: false, error: "Paste CSV (with a header row) or a JSON array to import." }
  return mutate((s) => {
    const p = activeProject(s)
    const object = getObject(p, asString(input.object)) ?? getObject(p, "person")
    if (!object) return { ok: false, error: `No object "${input.object}".` }
    const dedupeKey = asString(input.dedupeOn) || object.fields.find((f) => f.unique)?.key
    let mapping: Record<string, string> = {}
    try {
      if (input.mapping) mapping = JSON.parse(asString(input.mapping))
    } catch {
      mapping = {}
    }

    let rows: Record<string, unknown>[] = []
    // JSON array?
    try {
      const arr = JSON.parse(text)
      if (Array.isArray(arr)) rows = arr as Record<string, unknown>[]
    } catch {
      // CSV (header row required for field mapping).
      const lines = text.split(/\r?\n/).filter((l) => l.trim())
      if (lines.length) {
        const headers = lines[0]!.split(",").map((h) => h.trim())
        for (let i = 1; i < lines.length; i++) {
          const cells = lines[i]!.split(",").map((c) => c.trim())
          const obj: Record<string, unknown> = {}
          headers.forEach((h, idx) => (obj[h] = cells[idx]))
          rows.push(obj)
        }
      }
    }

    let added = 0
    let skipped = 0
    const fieldByLower = new Map(object.fields.map((f) => [f.key.toLowerCase(), f]))
    for (const raw of rows) {
      const values: Record<string, unknown> = {}
      for (const [col, val] of Object.entries(raw)) {
        const targetKey = mapping[col] ?? col
        const f = fieldByLower.get(targetKey.toLowerCase())
        if (f) values[f.key] = val
        else if (targetKey.toLowerCase() === "company") values.company = val // relation convenience
      }
      // dedupe on a unique field
      if (dedupeKey && values[dedupeKey] !== undefined) {
        const exists = ensureRecordsBucket(p, object.key).some(
          (r) => String(r[dedupeKey] ?? "").toLowerCase() === String(values[dedupeKey]).toLowerCase(),
        )
        if (exists) {
          skipped++
          continue
        }
      }
      const built = buildRecord(p, object, values)
      if (!built.ok) {
        skipped++
        continue
      }
      ensureRecordsBucket(p, object.key).push(built.record)
      timeline(p, object.key, built.record.id, "record.imported", `Imported ${computeTitle(built.record, object)}`)
      added++
    }
    return { ok: true, object: object.key, added, skipped }
  })
}

function toCsv(object: CrmObjectDef, rows: CrmRecord[]): string {
  const cols = object.fields.map((f) => f.key)
  const header = cols.join(",")
  const body = rows
    .map((r) => cols.map((c) => `${String(r[c] ?? "").replace(/"/g, '""')}`).join(","))
    .join("\n")
  return `${header}\n${body}`
}

export async function exportRecords(input: { object?: string; viewId?: string; format?: string }) {
  const s = await loadStore()
  const p = activeProject(s)
  const view = getView(p, asString(input.viewId))
  const object = getObject(p, asString(input.object) || view?.object || "")
  if (!object) return { ok: false, error: `No object "${input.object}".` }
  let rows = rowsForObject(p, object)
  if (view) {
    rows = applyFilters(rows, view.filters)
    rows = applySort(rows, view.sort)
  }
  const format = asString(input.format).toLowerCase() === "csv" ? "csv" : "json"
  return {
    ok: true,
    object: object.key,
    format,
    count: rows.length,
    data: format === "csv" ? toCsv(object, rows) : JSON.stringify(rows, null, 2),
  }
}

// ── summary (per active project) ──

export async function summary() {
  const s = await loadStore()
  const p = activeProject(s)
  const opportunities = p.records.opportunity ?? []
  const { won, lost } = terminalStageSets(p)
  const open = opportunities.filter((o) => !isClosedStage(o.stage, won, lost))
  const pipelineValue = open.reduce((sum, o) => sum + (Number(o.amount) || 0), 0)
  const wonValue = opportunities
    .filter((o) => isWonStage(o.stage, won))
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0)
  const counts: Record<string, number> = {}
  for (const o of p.objects) counts[o.key] = (p.records[o.key] ?? []).length
  return {
    project: p.name,
    projectId: p.id,
    currency: projectCurrency(p),
    companyCount: counts.company ?? 0,
    personCount: counts.person ?? 0,
    openOpportunities: open.length,
    pipelineValue,
    wonValue,
    counts,
  }
}

// ── render_block: assemble a full PluginCrmBlock for the active project ─────────

export async function renderBlock(input: { object?: string; viewId?: string }) {
  const s = await loadStore()
  const p = activeProject(s)
  const activeObjects = p.objects.filter((o) => o.active)
  const requested = asString(input.object) || p.activeObject || activeObjects[0]?.key || p.objects[0]?.key
  const activeObject = getObject(p, requested) ?? activeObjects[0] ?? p.objects[0]
  if (!activeObject) {
    return { id: "crm-main", type: "crm", activeObject: "", submitToolName: "crm.command", objects: [], views: [], rows: [] }
  }

  // objects[] → ONLY the 8 base-typed fields the renderer can draw (metaType
  // is already mapped down to `type` at add-field time; we project the subset).
  const objects = activeObjects.map((o) => ({
    key: o.key,
    label: o.label,
    singular: o.singular,
    ...(o.icon ? { icon: o.icon } : {}),
    fields: o.fields
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((f) => ({
        key: f.key,
        label: f.label,
        type: f.type,
        ...(f.required ? { required: true } : {}),
        ...(f.object ? { object: f.object } : {}),
        ...(f.options ? { options: f.options } : {}),
        ...(f.type === "currency" ? { currencyCode: normalizeCurrency(f.currencyCode, projectCurrency(p)) } : {}),
      })),
  }))

  // views[] → renderer shape { id, object, label, mode, group_by }.
  const views = p.views
    .filter((v) => activeObjects.some((o) => o.key === v.object))
    .map((v) => ({
      id: v.id,
      object: v.object,
      label: v.label,
      mode: v.mode,
      group_by: v.groupBy ?? null,
      // The columns this view shows (Twenty-style). The renderer draws these as the
      // table's columns; omitted/empty means the renderer falls back to all fields.
      ...(v.visibleFields?.length ? { visible_fields: v.visibleFields } : {}),
      ...(v.filters ? { filters: JSON.stringify(v.filters) } : {}),
      ...(v.sort ? { sort: JSON.stringify(v.sort) } : {}),
    }))

  // rows[] for ALL active objects (renderer filters by row.object===activeObject),
  // joined + computed, with `title` and (for select-grouped objects) `stage`.
  const view = getView(p, asString(input.viewId)) ?? p.views.find((v) => v.object === activeObject.key)
  const rows: CrmRecord[] = []
  for (const o of activeObjects) {
    let objRows = rowsForObject(p, o)
    if (o.key === activeObject.key && view) {
      objRows = applyFilters(objRows, view.filters)
      objRows = applySort(objRows, view.sort)
    }
    // Ensure each row carries the renderer-required `stage` for board mode.
    const groupField = (o.key === activeObject.key ? view?.groupBy : undefined) ?? "stage"
    for (const r of objRows) {
      if (r[groupField] !== undefined && r.stage === undefined) r.stage = r[groupField]
      rows.push(r)
    }
  }

  // stages[] from the active object's groupBy (or its `stage`) select options.
  const groupKey =
    (view?.object === activeObject.key ? view?.groupBy : undefined) ??
    (activeObject.fields.find((f) => f.key === "stage")?.key ?? activeObject.fields.find((f) => f.type === "select")?.key)
  const groupField = activeObject.fields.find((f) => f.key === groupKey)
  const stages = (groupField?.options ?? []).map((o) => ({ id: o.value, label: o.label }))

  return {
    id: "crm-main",
    type: "crm" as const,
    currency: projectCurrency(p),
    title: `${p.name} — ${activeObject.label}`,
    activeObject: activeObject.key,
    submitToolName: "crm.command",
    objects,
    views,
    rows,
    stages,
    timeline: p.timeline.slice(0, 30),
  }
}

// ── command: the CRUD dispatcher the crm block submits to ──────────────────────
//
// Implements the renderer's EXACT submit vocabulary. `payload` is a JSON STRING
// (the renderer emits payload: JSON.stringify(...)); JSON.parse it here.

export async function command(input: { command?: string; object?: string; id?: string; payload?: string }) {
  const cmd = asString(input.command)
  let payload: Record<string, unknown> = {}
  if (input.payload !== undefined && input.payload !== null) {
    if (typeof input.payload === "string") {
      try {
        payload = JSON.parse(input.payload)
      } catch {
        payload = {}
      }
    } else if (typeof input.payload === "object") {
      payload = input.payload as Record<string, unknown>
    }
  }

  switch (cmd) {
    case "record.create":
      return addRecord({ object: input.object, values: JSON.stringify(payload) })
    case "record.bulk_create": {
      const arr = Array.isArray(payload) ? payload : (payload.records as unknown[]) ?? []
      let added = 0
      for (const row of arr as Record<string, unknown>[]) {
        const res = (await addRecord({ object: input.object, values: JSON.stringify(row) })) as { ok?: boolean }
        if (res?.ok) added++
      }
      return { ok: true, added }
    }
    case "record.update":
      return updateRecord({ object: input.object, id: input.id, values: JSON.stringify(payload) })
    case "record.delete":
      return deleteRecord({ object: input.object, id: input.id })
    case "view.save":
      return createView({
        object: payload.object ?? input.object,
        label: payload.label,
        mode: payload.mode,
        groupBy: payload.groupBy ?? payload.group_by,
        visibleFields: payload.visibleFields,
        sort: payload.sort,
        filters: payload.filters,
        id: payload.id,
      } as Record<string, unknown>)
    case "field.update":
      return editField({
        object: payload.object ?? input.object,
        key: payload.key ?? input.id,
        label: payload.label,
        options: payload.options,
        required: payload.required,
        order: payload.order,
        default: payload.default,
        formula: payload.formula,
        currencyCode: payload.currencyCode,
      } as Record<string, unknown>)
    default:
      return { ok: false, error: `Unknown command "${cmd}".` }
  }
}

// ── back-compat shims (so nothing the old CRM did regresses) ───────────────────
//
// The old plugin shipped crm.add_contact / crm.list_contacts /
// crm.list_companies / crm.list_opportunities / crm.get_contact /
// crm.import_contacts. These now delegate to the generic engine on the active
// project's standard objects.

export async function listContacts() {
  return listRecords({ object: "person" })
}
export async function listCompanies() {
  return listRecords({ object: "company" })
}
export async function listOpportunities() {
  return listRecords({ object: "opportunity" })
}
export async function getContact(id: string) {
  return getRecord({ object: "person", id })
}
export async function addContact(input: { name?: string; email?: string; jobTitle?: string; company?: string }) {
  return addRecord({ object: "person", ...input })
}
export async function importContacts(input: { data?: string }) {
  return importRecords({ object: "person", data: input.data })
}

// ── notes / tasks / activity (Twenty parity ergonomic helpers) ─────────────────
// Thin wrappers over the generic record engine so the AI + UI have first-class
// note/task verbs (and so they're discoverable as their own tools).

export async function addNote(
  input: { title?: string; body?: string; author?: string; companyId?: string; personId?: string; opportunityId?: string } & Record<string, unknown>,
) {
  return addRecord({ object: "note", ...input })
}
export async function listNotes(input: { query?: string } = {}) {
  return listRecords({ object: "note", query: input.query })
}
export async function addTask(
  input: { title?: string; status?: string; dueAt?: string; assignee?: string; body?: string; companyId?: string; personId?: string; opportunityId?: string } & Record<string, unknown>,
) {
  return addRecord({ object: "task", ...input })
}
export async function listTasks(input: { status?: string; query?: string } = {}) {
  const filters = input.status
    ? JSON.stringify({ op: "and", conditions: [{ field: "status", operator: "is", value: input.status }] })
    : undefined
  return listRecords({ object: "task", query: input.query, filters })
}
export async function completeTask(input: { id?: string }) {
  return updateRecord({ object: "task", id: input.id, values: JSON.stringify({ status: "done" }) })
}
// Append a free-form activity entry to a record's timeline (logged call, email,
// meeting, etc.) — the detail page's activity feed reads project.timeline.
export async function logActivity(
  input: { object?: string; id?: string; note?: string; kind?: string } & Record<string, unknown>,
) {
  return mutate((s) => {
    const p = activeProject(s)
    const object = asString(input.object)
    const recordId = asString(input.id)
    const text = asString(input.note).trim()
    if (!text) return { ok: false, error: "Provide a note to log." }
    timeline(p, object, recordId, asString(input.kind) || "activity.logged", text)
    return { ok: true, logged: text }
  })
}
