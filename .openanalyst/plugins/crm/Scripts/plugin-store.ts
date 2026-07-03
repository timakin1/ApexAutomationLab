// plugin-store.ts — a SHARED, portable, project-scoped durable store helper.
//
// THE PROBLEM it solves
//  • A bundled plugin script resolves its own folder via `import.meta.url`, so a
//    JSON store written there lands in the REPO folder and is shared across every
//    project (a leak). Only project-INSTALLED copies are project-scoped.
//  • Cross-plugin reads (the main chat or another app wanting plugin X's context)
//    had no generic path — base tools live in frozen files.
//
// THE DESIGN (additive, never replaces the JSON source-of-truth)
//  • Project root is resolved from the runtime handshake the engine sets around
//    every script dispatch: `inputs.root || $OPENANALYST_PROJECT_DIR || cwd`.
//    The engine fills both from the open-project AsyncLocalStorage (see
//    packages/openanalyst/src/plugin/mcp-projection.ts + project-context.ts), so
//    this is correct in chat, cron, and headless — and project-scoped even for a
//    BUNDLED default that physically lives in the repo.
//  • The store lives at `<projectRoot>/.openanalyst/plugin-store/<pluginId>.db`
//    (one SQLite file per plugin) so every plugin's project context sits in a
//    single, predictable, cross-plugin-readable place.
//  • SQLITE first (node:sqlite under node — the engine runtime; bun:sqlite under
//    bun), JSON FALLBACK if neither sqlite module loads. Same API either way, so
//    callers never branch on the engine.
//  • The plugin's OWN portable JSON file (state/*.json) stays the source of
//    truth. This layer MIRRORS that snapshot into the project store and exposes
//    it for cross-plugin reads — it does not move or own the canonical data.
//
// PORTABLE: node built-ins only (no @/ engine imports, no contract import — those
// are unavailable to dynamically-imported plugin scripts). EXPLICIT .ts on every
// relative import is irrelevant here (this file imports only node builtins).

// OA-03 runtime note: this helper mirrors compact context for legacy file-store
// scripts. Live CRM app state is the SQLite runtime when `crm.view` and
// `crm.command` are visible.

import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs"
import { readFile, writeFile, mkdir } from "node:fs/promises"
import path from "node:path"

// ── project-root resolution (the runtime handshake) ─────────────────────────────

/**
 * Resolve the OPEN-PROJECT root for a script call. Order:
 *   1. inputs.root          — an explicit caller-supplied root always wins.
 *   2. $OPENANALYST_PROJECT_DIR — the engine handshake (set from the per-request
 *      ALS around script dispatch). Correct in chat/cron/headless.
 *   3. process.cwd()        — last-resort fallback (CLI/headless where cwd IS the
 *      project; in the desktop main process cwd is HOME, but there the handshake
 *      is always set, so we never actually fall through to this there).
 */
export function resolveProjectRoot(inputs?: { root?: unknown }): string {
  const explicit = inputs && inputs.root != null ? String(inputs.root).trim() : ""
  if (explicit) return explicit
  const env = (process.env.OPENANALYST_PROJECT_DIR ?? "").trim()
  if (env) return env
  return process.cwd()
}

/** `<projectRoot>/.openanalyst/plugin-store` — where every plugin's project store lives. */
export function projectStoreDir(projectRoot: string): string {
  return path.join(projectRoot, ".openanalyst", "plugin-store")
}

// ── SQLite driver shim (node:sqlite | bun:sqlite | JSON fallback) ────────────────

type Driver = {
  engine: "node-sqlite" | "bun-sqlite" | "json"
  run(sql: string, params?: readonly unknown[]): void
  get(sql: string, params?: readonly unknown[]): Record<string, unknown> | undefined
  all(sql: string, params?: readonly unknown[]): Record<string, unknown>[]
  close(): void
}

// Try node:sqlite (DatabaseSync) → the engine runtime. Returns undefined if the
// module isn't present (e.g. older node) so the caller can fall back.
async function tryNodeSqlite(file: string): Promise<Driver | undefined> {
  try {
    const mod = (await import("node:sqlite")) as {
      DatabaseSync?: new (p: string) => {
        exec(sql: string): void
        prepare(sql: string): {
          run(...p: unknown[]): unknown
          get(...p: unknown[]): unknown
          all(...p: unknown[]): unknown
        }
        close(): void
      }
    }
    if (!mod.DatabaseSync) return undefined
    const db = new mod.DatabaseSync(file)
    return {
      engine: "node-sqlite",
      run: (sql, params = []) => {
        db.prepare(sql).run(...params)
      },
      get: (sql, params = []) => (db.prepare(sql).get(...params) as Record<string, unknown> | undefined) ?? undefined,
      all: (sql, params = []) => (db.prepare(sql).all(...params) as Record<string, unknown>[]) ?? [],
      close: () => db.close(),
    }
  } catch {
    return undefined
  }
}

// Try bun:sqlite (Database) → the bun runtime.
async function tryBunSqlite(file: string): Promise<Driver | undefined> {
  try {
    const mod = (await import("bun:sqlite")) as {
      Database?: new (p: string) => {
        exec(sql: string): void
        query(sql: string): { run(...p: unknown[]): unknown; get(...p: unknown[]): unknown; all(...p: unknown[]): unknown }
        close(): void
      }
    }
    if (!mod.Database) return undefined
    const db = new mod.Database(file)
    return {
      engine: "bun-sqlite",
      run: (sql, params = []) => {
        db.query(sql).run(...params)
      },
      get: (sql, params = []) => (db.query(sql).get(...params) as Record<string, unknown> | undefined) ?? undefined,
      all: (sql, params = []) => (db.query(sql).all(...params) as Record<string, unknown>[]) ?? [],
      close: () => db.close(),
    }
  } catch {
    return undefined
  }
}

// JSON-file fallback driver — a tiny in-process kv emulation that persists to
// `<file>.json`. Used only when neither sqlite module is importable, so the store
// API is always available (sqlite is never a hard dependency at runtime).
function jsonDriver(file: string): Driver {
  const jsonFile = `${file}.json`
  let table: Record<string, { v: string; updated_at: number }> = {}
  try {
    // Synchronous best-effort load so the driver is ready immediately.
    if (existsSync(jsonFile)) table = JSON.parse(readFileSync(jsonFile, "utf8")) as typeof table
  } catch {
    table = {}
  }
  const persist = () => {
    try {
      mkdirSync(path.dirname(jsonFile), { recursive: true })
      writeFileSync(jsonFile, JSON.stringify(table, null, 2), "utf8")
    } catch {
      /* best-effort */
    }
  }
  return {
    engine: "json",
    run: (_sql, params = []) => {
      // Only the upsert shape is used by this helper; emulate it directly.
      const [k, v, at] = params as [string, string, number]
      if (typeof k === "string") {
        table[k] = { v: String(v ?? ""), updated_at: Number(at) || Date.now() }
        persist()
      }
    },
    get: (_sql, params = []) => {
      const [k] = params as [string]
      const row = table[k]
      return row ? { k, v: row.v, updated_at: row.updated_at } : undefined
    },
    all: () => Object.entries(table).map(([k, row]) => ({ k, v: row.v, updated_at: row.updated_at })),
    close: () => {
      /* nothing to close */
    },
  }
}

// ── the project-scoped store ─────────────────────────────────────────────────────

export type ProjectStore = {
  engine: Driver["engine"]
  pluginId: string
  file: string
  /** Read a JSON value by key (parsed). undefined if absent or unparseable. */
  get<T = unknown>(key: string): T | undefined
  /** Upsert a JSON value by key (stringified). */
  set(key: string, value: unknown): void
  /** Every key in this plugin's store, newest-first, with parsed values. */
  all(): { key: string; value: unknown; updatedAt: number }[]
  close(): void
}

// Open (or create) a plugin's project-scoped store. `pluginId` namespaces the
// file so each plugin gets its own DB and cross-plugin reads address by id.
export async function openProjectStore(opts: {
  pluginId: string
  inputs?: { root?: unknown }
  projectRoot?: string
}): Promise<ProjectStore> {
  const root = opts.projectRoot ?? resolveProjectRoot(opts.inputs)
  const dir = projectStoreDir(root)
  mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${sanitizeId(opts.pluginId)}.db`)

  const driver = (await tryNodeSqlite(file)) ?? (await tryBunSqlite(file)) ?? jsonDriver(file)
  // kv table: one row per key, JSON-encoded value. Stable across both engines.
  if (driver.engine !== "json") {
    driver.run("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at INTEGER NOT NULL)")
  }
  const UPSERT =
    "INSERT INTO kv (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at"

  return {
    engine: driver.engine,
    pluginId: opts.pluginId,
    file,
    get<T = unknown>(key: string): T | undefined {
      const row = driver.get("SELECT v FROM kv WHERE k = ?", [key])
      if (!row || typeof row.v !== "string") return undefined
      try {
        return JSON.parse(row.v) as T
      } catch {
        return undefined
      }
    },
    set(key: string, value: unknown): void {
      driver.run(UPSERT, [key, JSON.stringify(value ?? null), Date.now()])
    },
    all() {
      return driver
        .all("SELECT k, v, updated_at FROM kv ORDER BY updated_at DESC", [])
        .map((row) => {
          let value: unknown
          try {
            value = typeof row.v === "string" ? JSON.parse(row.v) : row.v
          } catch {
            value = row.v
          }
          return { key: String(row.k), value, updatedAt: Number(row.updated_at) || 0 }
        })
    },
    close: () => driver.close(),
  }
}

function sanitizeId(id: string): string {
  return String(id).replace(/[^a-zA-Z0-9_-]+/g, "_") || "plugin"
}

// snapshot mirror for legacy file helpers

// The well-known key under which a plugin mirrors compact context for
// cross-plugin reads. Keeping it stable means any reader knows where to look.
export const SNAPSHOT_KEY = "__snapshot__"

/**
 * Mirror a compact plugin snapshot into the project-scoped store.
 * Main chat and other plugins can read this context on demand.
 * Best-effort: a mirror failure never breaks the caller's primary write path.
 */
export async function mirrorSnapshot(opts: {
  pluginId: string
  snapshot: unknown
  inputs?: { root?: unknown }
  projectRoot?: string
}): Promise<{ ok: boolean; engine: ProjectStore["engine"]; file: string }> {
  const store = await openProjectStore({ pluginId: opts.pluginId, inputs: opts.inputs, projectRoot: opts.projectRoot })
  try {
    store.set(SNAPSHOT_KEY, { snapshot: opts.snapshot, at: Date.now() })
    return { ok: true, engine: store.engine, file: store.file }
  } finally {
    store.close()
  }
}

// ── cross-plugin read ────────────────────────────────────────────────────────────

/**
 * Read ANOTHER plugin's stored project context on demand. Returns the mirrored
 * snapshot (if the target plugin mirrors one) plus every key in its store. This
 * is the generic cross-plugin read the main chat / other apps use — exposed per
 * plugin as a thin `*.context` tool (base tools live in frozen files).
 *
 * READ-ONLY and resilient: a missing/empty target store returns
 * `{ found: false }`, never throws.
 */
export async function readPluginContext(opts: {
  pluginId: string
  inputs?: { root?: unknown }
  projectRoot?: string
  /** Cap the number of raw kv rows returned (snapshot is always included). */
  limit?: number
}): Promise<{
  ok: true
  pluginId: string
  found: boolean
  engine: ProjectStore["engine"]
  file: string
  snapshot: unknown
  snapshotAt: number | null
  keys: { key: string; value: unknown; updatedAt: number }[]
}> {
  const store = await openProjectStore({ pluginId: opts.pluginId, inputs: opts.inputs, projectRoot: opts.projectRoot })
  try {
    const all = store.all()
    const snap = store.get<{ snapshot: unknown; at: number }>(SNAPSHOT_KEY)
    const limit = Number.isFinite(opts.limit) ? Math.max(0, Number(opts.limit)) : 50
    return {
      ok: true,
      pluginId: opts.pluginId,
      found: all.length > 0,
      engine: store.engine,
      file: store.file,
      snapshot: snap?.snapshot ?? null,
      snapshotAt: snap?.at ?? null,
      keys: all.filter((row) => row.key !== SNAPSHOT_KEY).slice(0, limit),
    }
  } finally {
    store.close()
  }
}

// ── JSON helper (kept here so reference plugins can share one snapshot reader) ────

/** Read+parse a plugin's canonical JSON store file; undefined on any failure. */
export async function readJsonFile<T = unknown>(file: string): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T
  } catch {
    return undefined
  }
}

/** Write a JSON file (mkdir -p). Used by callers that want an explicit mirror. */
export async function writeJsonFile(file: string, data: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(data, null, 2), "utf8")
}
