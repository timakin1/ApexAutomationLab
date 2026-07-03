import path from "node:path"
import fs from "node:fs"
import { fileURLToPath } from "node:url"
import { Database } from "bun:sqlite"
import { startWhatsAppConnectorServer } from "@openanalyst-ai/whatsapp-connector"

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE"

export type Session = {
  id: string
  name: string
  status: string
  phone?: string | null
  pushName?: string | null
  connectedAt?: string | null
  lastActive?: string | null
  createdAt?: string
  updatedAt?: string
}

export type Message = {
  id?: string
  messageId?: string
  chatId?: string
  from?: string
  to?: string
  contactId?: string
  contactNumber?: string
  contactName?: string
  chatName?: string
  chatType?: string
  pushName?: string
  displayName?: string
  body?: string
  text?: string
  type?: string
  source?: string
  timestamp?: number | string
  fromMe?: boolean
}

export type SessionStats = {
  total: number
  active: number
  ready: number
  disconnected: number
  byStatus: Record<string, number>
  memoryUsage?: { heapUsed: number; heapTotal: number; rss: number }
}

export type ApiResult<T> =
  | {
      ok: true
      data: T
      status?: number
    }
  | {
      ok: false
      error: string
      status?: number
    }

type ToolInput = Record<string, unknown>

type QrResponse = {
  qrCode: string
  status: string
}

type RuntimeConfig = {
  apiUrl: string
  apiKey: string
  connectorToken: string
  workspaceId: string
  timeoutMs: number
}

export type WhatsAppCache = {
  version: 1
  updatedAt: number
  status?: {
    connected: boolean
    canSendMessages: boolean
    apiOnline: boolean
    workspaceId?: string
    readySession?: Session
    restoringSession?: Session
    error?: string
  }
  sessions: Session[]
  messages: Message[]
}

const LOCAL_RUNTIME_HOST = "127.77.10.10"
const LOCAL_RUNTIME_PORT = "27853"
const DEFAULT_API_URL = `http://${LOCAL_RUNTIME_HOST}:${LOCAL_RUNTIME_PORT}`
const DEFAULT_API_KEY = "openanalyst-whatsapp-local"
const DEFAULT_SESSION_NAME = "OA-WhatsApp"
const WHATSAPP_ENV_KEYS = {
  apiUrl: ["OPENANALYST_WHATSAPP_LOCAL_API_URL", "OPENANALYST_WHATSAPP_API_URL"],
  apiKey: ["OPENANALYST_WHATSAPP_LOCAL_API_KEY", "OPENANALYST_WHATSAPP_API_KEY"],
  connectorToken: ["OPENANALYST_WHATSAPP_CONNECTOR_TOKEN"],
  workspaceId: ["OPENANALYST_WHATSAPP_WORKSPACE_ID"],
}
const localWhatsAppEnv = readLocalWhatsAppEnv()
const RUNTIME_START_TIMEOUT_MS = 45_000
const RUNTIME_RETRY_DELAY_MS = 1_000
const QR_START_TIMEOUT_MS = 18_000
const QR_START_RETRY_DELAY_MS = 1_500
const runtimeStartState: { promise?: Promise<boolean>; lastAttempt: number; error: string } = {
  lastAttempt: 0,
  error: "",
}
const CACHE_KEY = "cache"
const STARTING_MESSAGE = "No phone connected. Open Accounts and create a QR login."
const MIME_BY_EXTENSION: Record<string, string> = {
  "7z": "application/x-7z-compressed",
  aac: "audio/aac",
  avi: "video/x-msvideo",
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  m4a: "audio/mp4",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  mpeg: "video/mpeg",
  mpg: "video/mpeg",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  odt: "application/vnd.oasis.opendocument.text",
  ogg: "audio/ogg",
  pdf: "application/pdf",
  png: "image/png",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  rar: "application/vnd.rar",
  txt: "text/plain",
  wav: "audio/wav",
  webm: "video/webm",
  webp: "image/webp",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
}
let writeChain: Promise<void> = Promise.resolve()

function ensureNoProxy(host: string) {
  for (const key of ["NO_PROXY", "no_proxy"] as const) {
    const items = (process.env[key] ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
    if (!items.some((value) => value.toLowerCase() === host.toLowerCase())) items.push(host)
    process.env[key] = items.join(",")
  }
}

ensureNoProxy(LOCAL_RUNTIME_HOST)

function str(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback
}

function num(value: unknown, fallback: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function bool(value: unknown, fallback: boolean) {
  if (typeof value === "boolean") return value
  if (typeof value !== "string") return fallback
  if (/^(true|1|yes)$/i.test(value)) return true
  if (/^(false|0|no)$/i.test(value)) return false
  return fallback
}

function publicError(value: unknown) {
  const message = value instanceof Error ? value.message : String(value || "")
  if (!message) return STARTING_MESSAGE
  if (/fetch failed|ECONNREFUSED|connect|localhost|127\.0\.0\.1|127\.77\.10\.10|2785|27853|OPENANALYST|OPENWA|API|endpoint|runtime|service files/i.test(message)) return STARTING_MESSAGE
  return message
}

function normalizeApiUrl(value: string) {
  const trimmed = value.trim().replace(/\/+$/, "")
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`
}

function parseEnvFile(text: string) {
  return Object.fromEntries(
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=")
        return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^["']|["']$/g, "")]
      }),
  )
}

function envCandidatesFrom(startDir: string): string[] {
  const parent = path.dirname(startDir)
  const candidates = [
    path.resolve(startDir, "packages", "plugin-apps", "whatsapp", ".env.local"),
    path.resolve(startDir, "plugin-apps", "whatsapp", ".env.local"),
    path.resolve(startDir, "resources", "plugin-apps", "whatsapp", ".env.local"),
    path.resolve(startDir, "default-plugins", "whatsapp", "Config", ".env.local"),
  ]
  if (parent === startDir) return candidates
  return [...candidates, ...envCandidatesFrom(parent)]
}

function readLocalWhatsAppEnv() {
  const scriptDir =
    typeof import.meta.dir === "string" && import.meta.dir
      ? import.meta.dir
      : path.dirname(fileURLToPath(import.meta.url))
  const candidates = [
    ...envCandidatesFrom(process.cwd()),
    ...envCandidatesFrom(scriptDir),
    path.resolve(scriptDir, "..", "Config", ".env.local"),
    path.resolve(scriptDir, "..", "Config", "whatsapp.env"),
    ...(process.env.OPENANALYST_DESKTOP_RESOURCES_PATH
      ? envCandidatesFrom(process.env.OPENANALYST_DESKTOP_RESOURCES_PATH).concat([
          path.resolve(process.env.OPENANALYST_DESKTOP_RESOURCES_PATH, "default-plugins", "whatsapp", "Config", ".env.local"),
        ])
      : []),
  ].filter((candidate, index, list) => list.indexOf(candidate) === index)
  const file = candidates.find((candidate) => fs.existsSync(candidate))
  if (!file) return {}
  return parseEnvFile(fs.readFileSync(file, "utf8"))
}

function folderDir(): string {
  return path.dirname(path.dirname(fileURLToPath(import.meta.url)))
}

function projectDir(input: ToolInput = {}): string {
  if (str(input.projectDirectory)) return path.resolve(str(input.projectDirectory))
  const marker = `${path.sep}.openanalyst${path.sep}plugins${path.sep}`
  const i = folderDir().indexOf(marker)
  if (i >= 0) return folderDir().slice(0, i)
  return process.cwd()
}

function stateDbFile(input: ToolInput = {}): string {
  return path.join(projectDir(input), ".openanalyst", "plugins", "whatsapp", "db", "whatsapp.sqlite")
}

function legacyStateFile(input: ToolInput = {}): string {
  return path.join(projectDir(input), "output", "whatsapp", "state", "whatsapp.json")
}

function emptyCache(): WhatsAppCache {
  return { version: 1, updatedAt: 0, sessions: [], messages: [] }
}

function normalizeSession(session: Session): Session {
  return {
    id: str(session.id),
    name: str(session.name),
    status: str(session.status, "unknown"),
    ...(session.phone ? { phone: str(session.phone) } : {}),
    ...(session.pushName ? { pushName: str(session.pushName) } : {}),
    ...(session.connectedAt ? { connectedAt: str(session.connectedAt) } : {}),
    ...(session.lastActive ? { lastActive: str(session.lastActive) } : {}),
    ...(session.createdAt ? { createdAt: str(session.createdAt) } : {}),
    ...(session.updatedAt ? { updatedAt: str(session.updatedAt) } : {}),
  }
}

function messageKey(message: Message, index = 0) {
  return str(message.id) || str(message.messageId) || `${str(message.chatId) || str(message.from) || str(message.to)}:${String(message.timestamp ?? "")}:${str(message.body) || str(message.text)}:${index}`
}

function normalizeMessage(message: Message, index = 0): Message {
  return {
    ...(str(message.id) ? { id: str(message.id) } : { id: messageKey(message, index) }),
    ...(str(message.messageId) ? { messageId: str(message.messageId) } : {}),
    ...(str(message.chatId) ? { chatId: str(message.chatId) } : {}),
    ...(str(message.from) ? { from: str(message.from) } : {}),
    ...(str(message.to) ? { to: str(message.to) } : {}),
    ...(str(message.contactId) ? { contactId: str(message.contactId) } : {}),
    ...(str(message.contactNumber) ? { contactNumber: str(message.contactNumber) } : {}),
    ...(str(message.contactName) ? { contactName: str(message.contactName) } : {}),
    ...(str(message.chatName) ? { chatName: str(message.chatName) } : {}),
    ...(str(message.chatType) ? { chatType: str(message.chatType) } : {}),
    ...(str(message.pushName) ? { pushName: str(message.pushName) } : {}),
    ...(str(message.displayName) ? { displayName: str(message.displayName) } : {}),
    ...(str(message.body) ? { body: str(message.body) } : {}),
    ...(str(message.text) ? { text: str(message.text) } : {}),
    ...(str(message.type) ? { type: str(message.type) } : {}),
    ...(str(message.source) ? { source: str(message.source) } : {}),
    ...(message.timestamp !== undefined ? { timestamp: message.timestamp } : {}),
    ...(typeof message.fromMe === "boolean" ? { fromMe: message.fromMe } : {}),
  }
}

function looksLikeMessage(value: unknown): value is Message {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false
  const message = value as Message
  return Boolean(message.id || message.messageId || message.chatId || message.from || message.to || message.body || message.text)
}

export function normalizeWhatsAppCache(cache: WhatsAppCache): WhatsAppCache {
  return {
    version: 1,
    updatedAt: num(cache.updatedAt, 0),
    ...(cache.status ? { status: cache.status } : {}),
    sessions: (Array.isArray(cache.sessions) ? cache.sessions : [])
      .map(normalizeSession)
      .filter((session) => session.id),
    messages: (Array.isArray(cache.messages) ? cache.messages : [])
      .map(normalizeMessage)
      .reduce((items, message, index) => [...items.filter((item) => messageKey(item, index) !== messageKey(message, index)), message], [] as Message[])
      .slice(0, 200),
  }
}

function openStateDb(input: ToolInput = {}) {
  fs.mkdirSync(path.dirname(stateDbFile(input)), { recursive: true })
  const db = new Database(stateDbFile(input), { create: true })
  db.run("PRAGMA journal_mode = WAL")
  db.run("PRAGMA synchronous = NORMAL")
  db.run("PRAGMA busy_timeout = 5000")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_cache (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_sessions (id TEXT PRIMARY KEY, name TEXT NOT NULL, status TEXT NOT NULL, phone TEXT, push_name TEXT, connected_at TEXT, last_active TEXT, created_at TEXT, updated_at TEXT, raw_json TEXT NOT NULL, cache_updated_at INTEGER NOT NULL)")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_chats (id TEXT PRIMARY KEY, name TEXT, type TEXT, last_message_at INTEGER, last_message_preview TEXT, raw_json TEXT NOT NULL, cache_updated_at INTEGER NOT NULL)")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_contacts (id TEXT PRIMARY KEY, phone TEXT, name TEXT, push_name TEXT, display_name TEXT, raw_json TEXT NOT NULL, cache_updated_at INTEGER NOT NULL)")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_messages (id TEXT PRIMARY KEY, session_id TEXT, chat_id TEXT, contact_id TEXT, direction TEXT NOT NULL, type TEXT, body TEXT, timestamp INTEGER, from_me INTEGER NOT NULL, from_id TEXT, to_id TEXT, raw_json TEXT NOT NULL, cache_updated_at INTEGER NOT NULL)")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_contact_aliases (alias TEXT PRIMARY KEY, contact_id TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'user', updated_at INTEGER NOT NULL)")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_automation_settings (id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 0, mode TEXT NOT NULL DEFAULT 'manual', confirmation TEXT NOT NULL DEFAULT 'external_writes', allowed_chats TEXT NOT NULL DEFAULT '[]', blocked_chats TEXT NOT NULL DEFAULT '[]', quiet_hours TEXT NOT NULL DEFAULT '{}', updated_at INTEGER NOT NULL)")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_bot_watch_rules (id TEXT PRIMARY KEY, bot_id TEXT NOT NULL, chat_id TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 0, handoff_mode TEXT NOT NULL DEFAULT 'draft', trigger_json TEXT NOT NULL DEFAULT '{}', response_policy TEXT NOT NULL DEFAULT 'require_confirmation', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)")
  db.run("CREATE TABLE IF NOT EXISTS whatsapp_automation_runs (id TEXT PRIMARY KEY, bot_id TEXT, status TEXT NOT NULL, intent TEXT, target_json TEXT NOT NULL DEFAULT '{}', result_json TEXT NOT NULL DEFAULT '{}', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)")
  return db
}

function jsonValue(value: unknown) {
  return JSON.stringify(value ?? null)
}

function cleanId(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : ""
}

function messageTimestamp(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim()) {
    const numeric = Number(value)
    if (Number.isFinite(numeric)) return numeric
    const parsed = Date.parse(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return 0
}

function messageId(message: Message, index: number) {
  return cleanId(message.id) || cleanId(message.messageId) || `${cleanId(message.chatId) || cleanId(message.from) || cleanId(message.to) || "message"}:${messageTimestamp(message.timestamp) || index}`
}

function messageChatId(message: Message) {
  return cleanId(message.chatId) || cleanId(message.fromMe ? message.to : message.from) || cleanId(message.to) || cleanId(message.from)
}

function messageContactId(message: Message) {
  return cleanId(message.contactId) || cleanId(message.contactNumber) || messageChatId(message).replace(/@(c\.us|s\.whatsapp\.net|lid|g\.us)$/i, "")
}

function messageDisplayName(message: Message) {
  return cleanId(message.displayName) || cleanId(message.chatName) || cleanId(message.contactName) || cleanId(message.pushName) || messageContactId(message)
}

function syncDerivedTables(db: Database, cache: WhatsAppCache) {
  db.run("DELETE FROM whatsapp_sessions")
  db.run("DELETE FROM whatsapp_chats")
  db.run("DELETE FROM whatsapp_contacts")
  db.run("DELETE FROM whatsapp_messages")

  const sessionInsert = db.query("INSERT INTO whatsapp_sessions (id, name, status, phone, push_name, connected_at, last_active, created_at, updated_at, raw_json, cache_updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
  for (const session of cache.sessions) {
    sessionInsert.run(
      session.id,
      session.name,
      session.status,
      session.phone ?? null,
      session.pushName ?? null,
      session.connectedAt ?? null,
      session.lastActive ?? null,
      session.createdAt ?? null,
      session.updatedAt ?? null,
      jsonValue(session),
      cache.updatedAt,
    )
  }

  const defaultSessionId = cache.status?.readySession?.id ?? cache.sessions[0]?.id ?? null
  const chatMap = new Map<string, { name: string; type: string; lastMessageAt: number; preview: string; raw: Message }>()
  const contactMap = new Map<string, Message>()
  const messageInsert = db.query("INSERT INTO whatsapp_messages (id, session_id, chat_id, contact_id, direction, type, body, timestamp, from_me, from_id, to_id, raw_json, cache_updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
  cache.messages.forEach((message, index) => {
    const chatId = messageChatId(message)
    const contactId = messageContactId(message)
    const timestamp = messageTimestamp(message.timestamp)
    const body = cleanId(message.body) || cleanId(message.text)
    messageInsert.run(
      messageId(message, index),
      defaultSessionId,
      chatId || null,
      contactId || null,
      message.fromMe ? "sent" : "received",
      cleanId(message.type) || "text",
      body,
      timestamp || null,
      message.fromMe ? 1 : 0,
      cleanId(message.from) || null,
      cleanId(message.to) || null,
      jsonValue(message),
      cache.updatedAt,
    )
    if (chatId) {
      const current = chatMap.get(chatId)
      if (!current || timestamp >= current.lastMessageAt)
        chatMap.set(chatId, {
          name: messageDisplayName(message),
          type: cleanId(message.chatType) || (chatId.endsWith("@g.us") ? "group" : "chat"),
          lastMessageAt: timestamp,
          preview: body,
          raw: message,
        })
    }
    if (contactId) contactMap.set(contactId, message)
  })

  const chatInsert = db.query("INSERT INTO whatsapp_chats (id, name, type, last_message_at, last_message_preview, raw_json, cache_updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
  for (const [id, chat] of chatMap) {
    chatInsert.run(id, chat.name || null, chat.type || null, chat.lastMessageAt || null, chat.preview || null, jsonValue(chat.raw), cache.updatedAt)
  }

  const contactInsert = db.query("INSERT INTO whatsapp_contacts (id, phone, name, push_name, display_name, raw_json, cache_updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
  for (const [id, message] of contactMap) {
    contactInsert.run(
      id,
      cleanId(message.contactNumber) || id.replace(/@(c\.us|s\.whatsapp\.net|lid|g\.us)$/i, ""),
      cleanId(message.contactName) || null,
      cleanId(message.pushName) || null,
      messageDisplayName(message) || null,
      jsonValue(message),
      cache.updatedAt,
    )
  }
}

function readLegacyCache(input: ToolInput = {}) {
  return fs.existsSync(legacyStateFile(input))
    ? normalizeWhatsAppCache(JSON.parse(fs.readFileSync(legacyStateFile(input), "utf8")) as WhatsAppCache)
    : undefined
}

async function loadCache(input: ToolInput = {}): Promise<WhatsAppCache> {
  const db = openStateDb(input)
  const row = db.query("SELECT value FROM whatsapp_cache WHERE key = ?").get(CACHE_KEY) as { value?: string } | undefined
  db.close()
  if (row?.value) return normalizeWhatsAppCache(JSON.parse(row.value) as WhatsAppCache)
  const legacy = readLegacyCache(input)
  if (legacy) await saveCache(input, legacy)
  return legacy ?? emptyCache()
}

async function saveCache(input: ToolInput, cache: WhatsAppCache): Promise<void> {
  const run = async () => {
    const normalized = normalizeWhatsAppCache({ ...cache, updatedAt: Date.now() })
    const db = openStateDb(input)
    db
      .query("INSERT INTO whatsapp_cache (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
      .run(CACHE_KEY, JSON.stringify(normalized), normalized.updatedAt)
    syncDerivedTables(db, normalized)
    db.close()
  }
  writeChain = writeChain.then(run, run)
  return writeChain
}

async function updateCache(input: ToolInput, patch: Partial<WhatsAppCache>) {
  const current = await loadCache(input)
  await saveCache(input, {
    ...current,
    ...patch,
    sessions: patch.sessions ?? current.sessions,
    messages: patch.messages ?? current.messages,
  })
}

async function updateCachedMessages(input: ToolInput, messages: Message[]) {
  const current = await loadCache(input)
  await saveCache(input, {
    ...current,
    messages: Array.from(
      [...messages.map(normalizeMessage), ...current.messages]
        .reduce((items, message) => items.set(messageKey(message), message), new Map<string, Message>())
        .values(),
    ).slice(0, 200),
  })
}

// The value configured locally (process env or a .env.local file), ignoring any
// value injected into `input` by the plugin runtime.
function localConfigValue(key: keyof typeof WHATSAPP_ENV_KEYS) {
  return WHATSAPP_ENV_KEYS[key].map((name) => process.env[name] || localWhatsAppEnv[name]).find((value) => str(value)) ?? ""
}

function configValue(input: ToolInput, key: keyof typeof WHATSAPP_ENV_KEYS) {
  const local = localConfigValue(key)
  const direct = str(input[key])
  if (key === "connectorToken") return bool(input.autoStart, false) ? direct : local || direct
  if (direct) return direct
  return local
}

function config(input: ToolInput = {}): RuntimeConfig {
  // The pre-minted connector token (the deploy writes it to .env.local) is the
  // credential the hosted connector verifies with its shared HS256 secret, so it
  // MUST win over the control-plane login token that the plugin runtime injects
  // into `input`. The login token is only a fallback for connector deployments
  // configured to validate it via /v2/account/openanalyst/me. (configValue already
  // applies this local-wins precedence for the connectorToken key.)
  return {
    apiUrl: normalizeApiUrl(
      configValue(input, "apiUrl") || DEFAULT_API_URL,
    ),
    apiKey: configValue(input, "apiKey") || process.env.OPENANALYST_API_KEY || DEFAULT_API_KEY,
    connectorToken: configValue(input, "connectorToken"),
    workspaceId: configValue(input, "workspaceId"),
    timeoutMs: num(input.timeoutMs, num(process.env.OPENANALYST_WHATSAPP_TIMEOUT_MS, 30000)),
  }
}

function runtimePort(apiUrl: string) {
  if (!URL.canParse(apiUrl)) return LOCAL_RUNTIME_PORT
  return new URL(apiUrl).port || LOCAL_RUNTIME_PORT
}

function isLoopbackApi(apiUrl: string) {
  if (!URL.canParse(apiUrl)) return false
  const host = new URL(apiUrl).hostname.toLowerCase()
  return host === LOCAL_RUNTIME_HOST || host === "localhost" || host === "127.0.0.1" || host === "::1" || host.startsWith("127.")
}

function shouldAutoStartRuntime(input: ToolInput, cfg: RuntimeConfig) {
  return bool(input.autoStart, false) && isLoopbackApi(cfg.apiUrl)
}

function authHeaders(cfg: RuntimeConfig): Record<string, string> {
  if (cfg.connectorToken) {
    return {
      Authorization: `Bearer ${cfg.connectorToken}`,
      ...(cfg.workspaceId ? { "X-OpenAnalyst-Workspace": cfg.workspaceId } : {}),
    }
  }
  const headers: Record<string, string> = { "X-API-Key": cfg.apiKey }
  if (cfg.workspaceId) headers["X-OpenAnalyst-Workspace"] = cfg.workspaceId
  return headers
}

async function runtimeReady(cfg: RuntimeConfig) {
  return fetch(`${cfg.apiUrl}/health`, {
    headers: authHeaders(cfg),
    signal: AbortSignal.timeout(2_500),
  })
    .then((response) => response.ok)
    .catch(() => false)
}

async function waitForRuntime(cfg: RuntimeConfig, timeoutMs = RUNTIME_START_TIMEOUT_MS) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    if (await runtimeReady(cfg)) return true
    await sleep(RUNTIME_RETRY_DELAY_MS)
  }
  return false
}

async function startRuntime(input: ToolInput, cfg: RuntimeConfig) {
  if (await runtimeReady(cfg)) return true
  if (runtimeStartState.promise) return runtimeStartState.promise
  if (Date.now() - runtimeStartState.lastAttempt < 10_000) return waitForRuntime(cfg, 8_000)

  runtimeStartState.lastAttempt = Date.now()
  runtimeStartState.promise = Promise.resolve()
    .then(async () => {
      const url = URL.canParse(cfg.apiUrl) ? new URL(cfg.apiUrl) : new URL(DEFAULT_API_URL)
      await startWhatsAppConnectorServer({ host: url.hostname || LOCAL_RUNTIME_HOST, port: Number(url.port || LOCAL_RUNTIME_PORT) })
      runtimeStartState.error = ""
      return waitForRuntime(cfg)
    })
    .catch((error: unknown) => {
      runtimeStartState.error = publicError(error)
      return false
    })

  return runtimeStartState.promise.finally(() => {
    runtimeStartState.promise = undefined
  })
}

function parseJson(value: string) {
  try {
    return JSON.parse(value) as unknown
  } catch {
    return value
  }
}

async function request<T>(
  input: ToolInput,
  method: HttpMethod,
  route: string,
  body?: unknown,
  retried = false,
): Promise<ApiResult<T>> {
  const cfg = config(input)
  return fetch(`${cfg.apiUrl}${route}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(cfg),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(cfg.timeoutMs),
  })
    .then(async (response) => {
      const text = await response.text()
      const data = text ? parseJson(text) : undefined
      if (!response.ok) {
        const error =
          response.status === 429
            ? "WhatsApp is catching up. Try again in a moment."
            : typeof data === "object" && data !== null && "message" in data
            ? String((data as { message: unknown }).message)
            : response.statusText
        return { ok: false, status: response.status, error } satisfies ApiResult<T>
      }
      return { ok: true, status: response.status, data: data as T } satisfies ApiResult<T>
    })
    .catch(async (error) => {
      if (!retried && shouldAutoStartRuntime(input, cfg)) {
        if (!(await startRuntime(input, cfg))) {
          return {
            ok: false,
            error: runtimeStartState.error || publicError(error),
          }
        }
        return request<T>(input, method, route, body, true)
      }
      return {
        ok: false,
        error: runtimeStartState.error || publicError(error),
      }
    })
}

function sessionName(input: ToolInput) {
  return str(input.name, DEFAULT_SESSION_NAME).replace(/[^a-zA-Z0-9-]/g, "-").slice(0, 50) || DEFAULT_SESSION_NAME
}

function phoneToChatId(value: string) {
  return value.trim()
}

function mediaMimetype(input: ToolInput) {
  return str(input.mimetype) || MIME_BY_EXTENSION[str(input.filename).split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream"
}

function activeRuntimeInput(input: ToolInput) {
  const directApiUrl = str(input.apiUrl)
  const localApiUrl = str(process.env.OPENANALYST_WHATSAPP_LOCAL_API_URL || localWhatsAppEnv.OPENANALYST_WHATSAPP_LOCAL_API_URL)
  return {
    ...input,
    apiUrl: directApiUrl && isLoopbackApi(directApiUrl) ? directApiUrl : localApiUrl || DEFAULT_API_URL,
    autoStart: true,
  }
}

function passiveRuntimeInput(input: ToolInput) {
  return { ...input, autoStart: false }
}

function readySession(sessions: Session[]) {
  return sessions.find((session) => ["ready", "connected"].includes(session.status.toLowerCase()))
}

function restoringSession(sessions: Session[]) {
  return sessions.find((session) => ["authenticating", "initializing"].includes(session.status.toLowerCase()))
}

function failedSession(session: Session) {
  return ["failed", "disconnected"].includes(session.status.toLowerCase())
}

function connectableSession(sessions: Session[]) {
  return (
    readySession(sessions) ??
    sessions.find((session) => ["qr_ready", "initializing", "authenticating", "created"].includes(session.status.toLowerCase())) ??
    sessions[0]
  )
}

function readySessionId(input: ToolInput, sessions: Session[]) {
  const requested = str(input.sessionId)
  const requestedSession = sessions.find((session) => session.id === requested)
  if (requestedSession && ["ready", "connected"].includes(requestedSession.status.toLowerCase())) return requestedSession.id
  return readySession(sessions)?.id
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

export async function health(input: ToolInput = {}) {
  return request<{ status: string; timestamp?: string; details?: Record<string, unknown> }>(passiveRuntimeInput(input), "GET", "/health")
}

export async function listSessions(input: ToolInput = {}) {
  const result = await request<Session[]>(input, "GET", "/sessions")
  if (!result.ok) return result
  const sessions = (Array.isArray(result.data) ? result.data : [result.data].filter(Boolean)).map(normalizeSession)
  await updateCache(input, { sessions }).catch(() => undefined)
  return { ok: true, data: sessions } satisfies ApiResult<Session[]>
}

export async function sessionStats(input: ToolInput = {}) {
  return request<SessionStats>(passiveRuntimeInput(input), "GET", "/sessions/stats/overview")
}

export async function getSession(input: ToolInput = {}) {
  return request<Session>(input, "GET", `/sessions/${encodeURIComponent(str(input.sessionId))}`)
}

export async function createSession(input: ToolInput = {}) {
  return request<Session>(activeRuntimeInput(input), "POST", "/sessions", {
    name: sessionName(input),
  })
}

export async function startSession(input: ToolInput = {}) {
  return request<Session>(activeRuntimeInput(input), "POST", `/sessions/${encodeURIComponent(str(input.sessionId))}/start`)
}

export async function stopSession(input: ToolInput = {}) {
  return request<Session>(activeRuntimeInput(input), "POST", `/sessions/${encodeURIComponent(str(input.sessionId))}/stop`)
}

export async function disconnectSession(input: ToolInput = {}) {
  return request<void>(activeRuntimeInput(input), "DELETE", `/sessions/${encodeURIComponent(str(input.sessionId))}`)
}

export async function getQr(input: ToolInput = {}) {
  return request<QrResponse>(activeRuntimeInput(input), "GET", `/sessions/${encodeURIComponent(str(input.sessionId))}/qr`)
}

export async function peekQr(input: ToolInput = {}) {
  return request<QrResponse>(passiveRuntimeInput(input), "GET", `/sessions/${encodeURIComponent(str(input.sessionId))}/qr`)
}

async function waitForQr(input: ToolInput, sessionId: string) {
  const started = Date.now()
  while (Date.now() - started < QR_START_TIMEOUT_MS) {
    const qr = await getQr({ ...input, sessionId })
    if (qr.ok || /already authenticated/i.test(qr.error)) return qr
    if (qr.status && qr.status !== 404 && !/QR is not ready/i.test(qr.error)) return qr
    await sleep(QR_START_RETRY_DELAY_MS)
  }
  return getQr({ ...input, sessionId })
}

export async function connectSession(input: ToolInput = {}) {
  const active = activeRuntimeInput(input)
  const sessions = await listSessions(active)
  if (!sessions.ok) return sessions

  const name = sessionName(input)
  const ready = sessions.data.find((session) => session.name === name && ["ready", "connected"].includes(session.status.toLowerCase())) ?? readySession(sessions.data)
  if (ready) {
    return {
      ok: true,
      data: {
        session: ready,
        qr: undefined,
        note: "WhatsApp is already connected. No QR scan is needed.",
      },
    }
  }

  const named = sessions.data.find((session) => session.name === name)
  const resetNamed = Boolean(named && bool(input.resetExisting, false) && !["ready", "connected"].includes(named.status.toLowerCase()))
  if (named && (failedSession(named) || resetNamed)) {
    const removed = await disconnectSession({ ...active, sessionId: named.id })
    if (!removed.ok) return removed
  }

  const sessionResult = named && !failedSession(named) && !resetNamed ? ({ ok: true, data: named } satisfies ApiResult<Session>) : await createSession(active)
  if (!sessionResult.ok) return sessionResult
  const session = sessionResult.data

  if (!["ready", "connected", "qr_ready", "initializing", "authenticating"].includes(session.status.toLowerCase())) {
    const started = await startSession({ ...active, sessionId: session.id })
    if (!started.ok && !/already started/i.test(started.error)) return started
  }

  const qr = await waitForQr(active, session.id)
  if (qr.ok) {
    return {
      ok: true,
      data: {
        session,
        qr: qr.data,
        note: "Open WhatsApp on your phone, choose Linked devices, then scan this code.",
      },
    } satisfies ApiResult<{ session: Session; qr: QrResponse; note: string }>
  }
  if (/already authenticated/i.test(qr.error)) {
    const refreshed = await getSession({ ...active, sessionId: session.id })
    return {
      ok: true,
      data: {
        session: refreshed.ok ? refreshed.data : session,
        qr: undefined,
        note: "Session is already authenticated. No QR scan is needed.",
      },
    }
  }
  if (qr.status && qr.status !== 404 && !/QR is not ready/i.test(qr.error)) return qr

  return {
    ok: true,
    data: {
      session,
      qr: undefined,
      note: "The WhatsApp login screen is starting. This app will keep checking for the QR automatically.",
    },
  }
}

export async function sendText(input: ToolInput = {}) {
  const active = activeRuntimeInput(input)
  const sessions = await listSessions(active)
  if (!sessions.ok) return sessions
  const sessionId = readySessionId(input, sessions.data)
  if (!sessionId) {
    const restoring = restoringSession(sessions.data)
    return {
      ok: false,
      error: restoring
        ? `WhatsApp login is restoring${restoring.phone ? ` for +${restoring.phone}` : ""}. Messages can send once the session status is Ready.`
        : "Connect a ready WhatsApp session first.",
    } satisfies ApiResult<never>
  }
  const session = sessions.data.find((item) => item.id === sessionId)
  if (session && !["ready", "connected"].includes(session.status.toLowerCase())) {
    return {
      ok: false,
      error: `WhatsApp login is ${session.status.replace(/_/g, " ")}. Messages are blocked until the session is Ready.`,
    } satisfies ApiResult<never>
  }
  const chatId = phoneToChatId(str(input.phoneOrChatId))
  const text = str(input.text)
  if (!chatId || !text) return { ok: false, error: "Phone/chat ID and message text are required." } satisfies ApiResult<never>
  const result = await request<Message>(active, "POST", `/sessions/${encodeURIComponent(sessionId)}/messages/send-text`, {
    chatId,
    text,
  })
  if (result.ok && looksLikeMessage(result.data)) await updateCachedMessages(active, [result.data]).catch(() => undefined)
  return result
}

export async function sendMedia(input: ToolInput = {}) {
  const active = activeRuntimeInput(input)
  const sessions = await listSessions(active)
  if (!sessions.ok) return sessions
  const sessionId = readySessionId(input, sessions.data)
  if (!sessionId) return { ok: false, error: "Connect a ready WhatsApp session first." } satisfies ApiResult<never>
  const session = sessions.data.find((item) => item.id === sessionId)
  if (session && !["ready", "connected"].includes(session.status.toLowerCase())) {
    return {
      ok: false,
      error: `WhatsApp login is ${session.status.replace(/_/g, " ")}. Messages are blocked until the session is Ready.`,
    } satisfies ApiResult<never>
  }
  const chatId = phoneToChatId(str(input.phoneOrChatId))
  const base64 = str(input.base64)
  const mimetype = mediaMimetype(input)
  if (!chatId || !base64) return { ok: false, error: "Phone/chat ID and attachment are required." } satisfies ApiResult<never>
  const route = mimetype.startsWith("image/")
    ? "send-image"
    : mimetype.startsWith("video/")
      ? "send-video"
      : mimetype.startsWith("audio/")
        ? "send-audio"
        : "send-document"
  const result = await request<Message>(active, "POST", `/sessions/${encodeURIComponent(sessionId)}/messages/${route}`, {
    chatId,
    base64,
    mimetype,
    filename: str(input.filename) || undefined,
    caption: str(input.caption) || undefined,
  })
  if (result.ok && looksLikeMessage(result.data)) await updateCachedMessages(active, [result.data]).catch(() => undefined)
  return result
}

export async function listMessages(input: ToolInput = {}) {
  const passive = passiveRuntimeInput(input)
  const sessions = await listSessions(passive)
  if (!sessions.ok) return sessions
  const sessionId = readySessionId(input, sessions.data) || connectableSession(sessions.data)?.id
  if (!sessionId) return { ok: false, error: "Create a WhatsApp session first." } satisfies ApiResult<never>

  const params = new URLSearchParams()
  if (str(input.chatId)) params.set("chatId", str(input.chatId))
  if (num(input.limit, 0)) params.set("limit", String(num(input.limit, 50)))
  if (num(input.offset, 0)) params.set("offset", String(num(input.offset, 0)))
  const result = await request<{ messages?: Message[]; total?: number } | Message[]>(
    passive,
    "GET",
    `/sessions/${encodeURIComponent(sessionId)}/messages${params.toString() ? `?${params}` : ""}`,
  )
  if (result.ok) await updateCachedMessages(passive, Array.isArray(result.data) ? result.data : result.data.messages ?? []).catch(() => undefined)
  return result
}

export async function connectionStatus(input: ToolInput = {}) {
  const runtime = bool(input.autoStart, false) ? activeRuntimeInput(input) : passiveRuntimeInput(input)
  const cfg = config(runtime)
  const sessions = await listSessions(runtime)
  if (!sessions.ok) return { connected: false, canSendMessages: false, apiOnline: false, workspaceId: cfg.workspaceId, error: publicError(sessions.error), sessions: [] }
  const status = {
    connected: Boolean(readySession(sessions.data)),
    canSendMessages: Boolean(readySession(sessions.data)),
    apiOnline: true,
    workspaceId: cfg.workspaceId,
    readySession: readySession(sessions.data),
    restoringSession: restoringSession(sessions.data),
    sessions: sessions.data,
  }
  await updateCache(input, {
    sessions: sessions.data,
    status: {
      connected: status.connected,
      canSendMessages: status.canSendMessages,
      apiOnline: status.apiOnline,
      ...(status.workspaceId ? { workspaceId: status.workspaceId } : {}),
      ...(status.readySession ? { readySession: status.readySession } : {}),
      ...(status.restoringSession ? { restoringSession: status.restoringSession } : {}),
    },
  }).catch(() => undefined)
  return status
}

export async function dataVersion(input: ToolInput = {}): Promise<{ version: number }> {
  const db = openStateDb(input)
  const row = db.query("SELECT updated_at FROM whatsapp_cache WHERE key = ?").get(CACHE_KEY) as { updated_at?: number } | undefined
  db.close()
  return { version: Number(row?.updated_at ?? 0) }
}
