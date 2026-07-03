// shopify/scripts/app.ts — the COHESIVE APP MODULE (the Shopify plugin's "brain").
//
// This is a faithful file-defined port of Arjun's origin/main `plugin-shopify`
// (packages/plugin-shopify/src/index.ts). His single TS module did three things:
//   1. a Shopify Admin API client (GraphQL/REST + token vault + write guardrail),
//   2. a workspace-SQLite "AI dashboard" (connection row + dashboard_state JSON
//      snapshot + dashboard_event history), and
//   3. host-rendered HTML artifact builders.
//
// PORT RULE APPLIED:
//   • The raw-fetch Admin client, the X-Shopify-Access-Token vault,
//     normalizeShopDomain/validateAdminAccessToken/redactToken, and all per-request
//     GraphQL/REST plumbing are DROPPED — auth + transport now belong to the user's
//     active provider-specific Shopify store credential. The plugin's Admin API
//     tools fetch provider rows and feed them into `ingestSnapshot` below.
//   • Arjun's THREE SQLite tables (shopify_connection / shopify_dashboard_state /
//     shopify_dashboard_event) collapse into ONE portable JSON document,
//     output/shopify/state/shopify.json, created on demand (mkdir recursive). NO token is ever
//     stored here.
//   • The local BRAIN — snapshot derivation, selection/focus/range state,
//     recommendation / action-matrix / trend derivations, the question catalog,
//     dashboard-event history, KPI/summary blocks and the account-view assembly —
//     is ported 1:1 as the NAMED async exports below. Each thin tools/*.md binds to
//     one via `binding: script` + `target: app#<handler>`.
//   • The HTML artifact builders + host PluginPageView are NOT ported as-is: in my
//     architecture the dashboard is the canvas (composeDashboard + a compose tool),
//     and the account is views/account.json.

import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { buildShopifyDashboardSnapshotFromData, loadShopifyDashboardSnapshot, type ShopifyDashboardFilters } from "./shopify-data.ts"
import { resolveShopifyCreds, shopifyCredentialStatus, type ShopifyCreds } from "./shopify-auth.ts"

// ── Types (snapshot is ported 1:1 from Arjun's DashboardSnapshot, minus the error transport) ──

export type DashboardFocus = "overview" | "revenue" | "products" | "customers" | "campaigns" | "actions"
export type RangeDays = 7 | 30 | 90 | 730

type ProductRow = {
  id: string
  title: string
  handle: string
  status: string
  inventory: number
  updatedAt: string
  recommendation: string
}
type CustomerRow = {
  id: string
  title: string
  email: string
  orders: number
  spent: number
  currency: string
  recommendation: string
}
type InventoryRow = {
  id: string
  sku: string
  tracked: boolean
  product: string
  variant: string
  status: string
  recommendation: string
}
type CampaignRow = { id: string; title: string; type: string; status: string; use: string }

type Trend = { labels: string[]; revenue: number[]; orders: number[] }

export type DashboardSnapshot = {
  fetchedAt: number
  focus: DashboardFocus
  rangeDays: RangeDays
  shopDomain: string
  shopName: string
  currency: string
  revenue: number
  orderCount: number
  aov: number
  productCount: number
  customerCount: number
  inventoryItems: number
  lowStockCount: number
  trend: Trend
  productRows: ProductRow[]
  customerRows: CustomerRow[]
  inventoryRows: InventoryRow[]
  campaignRows: CampaignRow[]
  recommendations: string[]
}

type ConnectionMeta = {
  shopName: string
  shopDomain: string
  currency: string
  connectedAt: number
}

type DashboardEvent = {
  id: string
  focus: DashboardFocus
  rangeDays: RangeDays
  question?: string
  createdAt: number
}

type ShopifyDataCache = {
  fetchedAt: number
  shop: Record<string, unknown>
  products: Record<string, unknown>[]
  orders: Record<string, unknown>[]
  customers: Record<string, unknown>[]
  pages: {
    products: number
    orders: number
    customers: number
  }
  complete: boolean
}

export type ShopifyState = {
  version: 1
  connection?: ConnectionMeta
  cache?: ShopifyDataCache
  dashboard: {
    focus: DashboardFocus
    rangeDays: RangeDays
    lastQuestion: string
    snapshot?: DashboardSnapshot
  }
  events: DashboardEvent[]
}

// ── Persistence (ONE portable file, created on demand; mirrors crm-store) ───────

function folderDir(): string {
  // …/shopify/scripts/app.ts → …/shopify
  return path.dirname(path.dirname(fileURLToPath(import.meta.url)))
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
function stateFile(): string {
  return path.join(pluginOutputDir(folderDir()), "state", "shopify.json")
}

// Cheap change token for the local store (output/shopify/state/shopify.json mtime). The
// plugin-app host polls it to push "data-changed" so the UI auto-refreshes when
// the chat (or a sync) writes — no manual Refresh needed.
export async function dataVersion(): Promise<{ version: number }> {
  try {
    const st = await stat(stateFile())
    return { version: Math.floor(st.mtimeMs) }
  } catch {
    return { version: 0 }
  }
}
// The project root is the grandparent of the .openanalyst-plugin dir; from the
// plugin folder we walk up to find a sibling `data/imports`. In this monorepo the
// plugin folder is the convenient anchor for the imports scan (campaignImports).
function importsDir(): string {
  return path.join(folderDir(), "data", "imports")
}

function emptyState(): ShopifyState {
  return {
    version: 1,
    dashboard: { focus: "overview", rangeDays: 730, lastQuestion: "" },
    events: [],
  }
}

export async function loadState(): Promise<ShopifyState> {
  try {
    const raw = await readFile(stateFile(), "utf8")
    const parsed = JSON.parse(raw) as Partial<ShopifyState>
    return {
      version: 1,
      connection: parsed.connection,
      dashboard: {
        focus: normalizeFocus(parsed.dashboard?.focus),
        rangeDays: normalizeRange(parsed.dashboard?.rangeDays),
        lastQuestion: parsed.dashboard?.lastQuestion ?? "",
        snapshot: parsed.dashboard?.snapshot,
      },
      events: Array.isArray(parsed.events) ? parsed.events : [],
      cache: parsed.cache,
    }
  } catch {
    return emptyState()
  }
}

// Single-file write with a tiny in-process queue so chat + UI + cron writers don't
// clobber each other (same discipline as crm-store.saveStore).
let writeChain: Promise<void> = Promise.resolve()
async function saveState(s: ShopifyState): Promise<void> {
  const run = async () => {
    const f = stateFile()
    await mkdir(path.dirname(f), { recursive: true })
    await writeFile(f, JSON.stringify(s, null, 2), "utf8")
  }
  writeChain = writeChain.then(run, run)
  return writeChain
}

const rid = (p: string) =>
  `${p}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`

// ── normalizers (port of Arjun's dashboardFocus / dashboardRange / questionByID) ──

const FOCI: DashboardFocus[] = ["overview", "revenue", "products", "customers", "campaigns", "actions"]
function normalizeFocus(v: unknown): DashboardFocus {
  const s = String(v ?? "").toLowerCase() as DashboardFocus
  return FOCI.includes(s) ? s : "overview"
}
function normalizeRange(v: unknown): RangeDays {
  const n = Number(v)
  if (n === 7 || n === 30 || n === 90 || n === 730) return n
  if (n > 0 && n <= 14) return 7
  if (n > 365) return 730
  if (n > 60) return 90
  return 30
}

// ── the analysis-question catalog (port of Arjun's dashboardQuestions array) ─────

type Question = { id: string; focus: DashboardFocus; title: string; description: string }
const QUESTIONS: Question[] = [
  {
    id: "revenue-change",
    focus: "revenue",
    title: "How is revenue trending?",
    description: "Revenue, orders, and AOV across the selected window, bucketed into a 7-point trend.",
  },
  {
    id: "campaign-efficiency",
    focus: "campaigns",
    title: "Are campaigns paying off?",
    description: "Join the store's revenue to local campaign-spend imports for ROAS / MER / CAC context.",
  },
  {
    id: "product-opportunities",
    focus: "products",
    title: "Which products need attention?",
    description: "Low-stock risk, drafts to publish, and best-sellers worth restocking.",
  },
  {
    id: "customer-segments",
    focus: "customers",
    title: "Who are my best customers?",
    description: "New vs. repeat segmentation by orders and lifetime spend.",
  },
  {
    id: "safe-updates",
    focus: "actions",
    title: "What can I safely change now?",
    description: "The prioritized action matrix — confirmation-gated writes and analysis-only items.",
  },
]
function questionByID(id?: string): Question | undefined {
  const key = String(id ?? "").trim().toLowerCase()
  return QUESTIONS.find((q) => q.id === key)
}

// ── number helpers (Arjun's money / round parity) ───────────────────────────────

function num(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0
  const n = Number(String(v ?? "").replace(/[^0-9.+-]/g, ""))
  return Number.isFinite(n) ? n : 0
}
function round2(n: number): number {
  return Math.round(n * 100) / 100
}
function asArray(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v as Record<string, unknown>[]
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v)
      if (Array.isArray(parsed)) return parsed as Record<string, unknown>[]
    } catch {
      /* not JSON */
    }
  }
  return []
}
function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? v as Record<string, unknown> : {}
}
function parseRecord(v: unknown, label: string) {
  if (v === undefined || v === null || v === "") return { ok: true as const, value: {} as Record<string, unknown> }
  if (typeof v === "object" && !Array.isArray(v)) return { ok: true as const, value: v as Record<string, unknown> }
  if (typeof v !== "string") return { ok: false as const, error: `${label} must be a JSON object.` }
  try {
    const parsed = JSON.parse(v) as unknown
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) return { ok: true as const, value: parsed as Record<string, unknown> }
    return { ok: false as const, error: `${label} must be a JSON object.` }
  } catch (error) {
    return { ok: false as const, error: `${label} must be valid JSON. ${error instanceof Error ? error.message : String(error)}` }
  }
}
function redactSecrets(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(redactSecrets)
  if (typeof v !== "object" || v === null) return v
  return Object.fromEntries(
    Object.entries(v as Record<string, unknown>).map(([key, value]) => [
      key,
      /token|secret|password|authorization/i.test(key) ? "[redacted]" : redactSecrets(value),
    ]),
  )
}

// Tolerantly pull a price off a Shopify order shape (Admin GraphQL nests money in
// totalPriceSet.shopMoney.amount; REST uses total_price; provider payloads can flatten it).
function orderTotal(o: Record<string, unknown>): number {
  const direct = o.totalPrice ?? o.total_price ?? o.total
  if (direct !== undefined && direct !== null) return num(direct)
  const set = (o.totalPriceSet ?? o.total_price_set) as Record<string, unknown> | undefined
  const money = (set?.shopMoney ?? set?.shop_money) as Record<string, unknown> | undefined
  return num(money?.amount)
}
function orderDate(o: Record<string, unknown>): number {
  const raw = o.createdAt ?? o.created_at ?? o.processedAt ?? o.processed_at
  const t = Date.parse(String(raw ?? ""))
  return Number.isFinite(t) ? t : 0
}

// ════════════════════════════════════════════════════════════════════════════
//  APP HANDLERS — one NAMED async export per thin tool (target: app#<name>)
// ════════════════════════════════════════════════════════════════════════════

// setConnectionMeta — persist safe connection metadata after a Shopify store
// credential is confirmed (port of Arjun's saveConnection minus the token).
export async function setConnectionMeta(i: {
  shopName?: string
  shopDomain?: string
  currency?: string
}) {
  const s = await loadState()
  const shopDomain = String(i?.shopDomain ?? "").trim()
  const connection: ConnectionMeta = {
    shopName: String(i?.shopName ?? "").trim() || shopDomain || "Shopify store",
    shopDomain,
    currency: (String(i?.currency ?? "").trim() || "USD").toUpperCase(),
    connectedAt: Date.now(),
  }
  s.connection = connection
  await saveState(s)
  return { ok: true, connection }
}

// connectionStatus — safe connection metadata for the Account header + KPI gating
// (port of Arjun's status() with no token/last4; secrets stay backend-only).
export async function connectionStatus(i?: { __credentials?: Record<string, string> }) {
  const s = await loadState()
  const c = s.connection
  // The active credential is injected by the host from the
  // platform credential store (Accounts/login.md → plugin-creds.json).
  const status = shopifyCredentialStatus(i ?? {})
  return {
    connected: status.connected,
    shopName: c?.shopName ?? status.shopDomain,
    shopDomain: status.shopDomain || (c?.shopDomain ?? ""),
    currency: c?.currency ?? "USD",
    authMode: status.mode,
    lastSyncedAt: s.dashboard.snapshot?.fetchedAt ?? null,
  }
}

// summary — headline KPIs for the Account Overview, read from the LAST persisted
// snapshot (NOT a live API call) so the account view is instant.
export async function summary() {
  const s = await loadState()
  const snap = s.dashboard.snapshot
  return {
    shopName: s.connection?.shopName ?? snap?.shopName ?? "",
    currency: snap?.currency ?? s.connection?.currency ?? "USD",
    revenue: snap?.revenue ?? 0,
    orderCount: snap?.orderCount ?? 0,
    aov: snap?.aov ?? 0,
    productCount: snap?.productCount ?? 0,
    customerCount: snap?.customerCount ?? 0,
    inventoryItems: snap?.inventoryItems ?? 0,
    lowStockCount: snap?.lowStockCount ?? 0,
  }
}

// ── trend bucketing (port of Arjun's 7-bucket dashboardTrend) ───────────────────

function buildTrend(orders: Record<string, unknown>[], rangeDays: number): Trend {
  const buckets = 7
  const now = Date.now()
  const span = rangeDays * 24 * 60 * 60 * 1000
  const start = now - span
  const width = span / buckets
  const revenue = new Array(buckets).fill(0) as number[]
  const orderCounts = new Array(buckets).fill(0) as number[]
  const labels: string[] = []
  for (let b = 0; b < buckets; b++) {
    const d = new Date(start + b * width)
    labels.push(`${d.getMonth() + 1}/${d.getDate()}`)
  }
  for (const o of orders) {
    const t = orderDate(o)
    if (!t || t < start) continue
    let idx = Math.floor((t - start) / width)
    if (idx < 0) idx = 0
    if (idx >= buckets) idx = buckets - 1
    revenue[idx] = round2(revenue[idx]! + orderTotal(o))
    orderCounts[idx] = orderCounts[idx]! + 1
  }
  return { labels, revenue, orders: orderCounts }
}

// ── row projections (port of Arjun's productRows/customerRows/inventoryRows) ─────

function projectProductRows(products: Record<string, unknown>[]): ProductRow[] {
  return products.map((p) => {
    const inventory = num(p.totalInventory ?? p.total_inventory ?? p.inventory)
    const status = String(p.status ?? "").toUpperCase() || "ACTIVE"
    let recommendation = "Healthy"
    if (status === "DRAFT") recommendation = "Publish — currently a draft"
    else if (inventory <= 0) recommendation = "Out of stock — restock or hide"
    else if (inventory <= 5) recommendation = "Low stock — restock soon"
    return {
      id: String(p.id ?? p.gid ?? ""),
      title: String(p.title ?? p.handle ?? "Untitled"),
      handle: String(p.handle ?? ""),
      status,
      inventory,
      updatedAt: String(p.updatedAt ?? p.updated_at ?? ""),
      recommendation,
    }
  })
}

function projectCustomerRows(customers: Record<string, unknown>[], currency: string): CustomerRow[] {
  return customers.map((c) => {
    const orders = num(c.numberOfOrders ?? c.orders_count ?? c.orders)
    const spentRaw = c.amountSpent ?? c.amount_spent ?? c.totalSpent ?? c.total_spent
    const spent =
      spentRaw && typeof spentRaw === "object"
        ? num((spentRaw as Record<string, unknown>).amount)
        : num(spentRaw)
    let recommendation = "New customer"
    if (orders >= 5) recommendation = "VIP — loyalty / early access"
    else if (orders >= 2) recommendation = "Repeat — nurture for VIP"
    else if (orders === 1) recommendation = "One-time — win-back flow"
    return {
      id: String(c.id ?? ""),
      title: String(
        c.displayName ??
          c.display_name ??
          (`${c.firstName ?? c.first_name ?? ""} ${c.lastName ?? c.last_name ?? ""}`.trim() || c.email || "Customer"),
      ),
      email: String(c.email ?? ""),
      orders,
      spent,
      currency,
      recommendation,
    }
  })
}

function projectInventoryRows(inventory: Record<string, unknown>[]): InventoryRow[] {
  return inventory.map((it) => {
    const tracked = Boolean(it.tracked ?? it.requiresShipping ?? false)
    const variant = it.variant as Record<string, unknown> | undefined
    const product = (variant?.product ?? it.product) as Record<string, unknown> | undefined
    const status = tracked ? "Tracked" : "Untracked"
    return {
      id: String(it.id ?? ""),
      sku: String(it.sku ?? variant?.sku ?? ""),
      tracked,
      product: String(product?.title ?? it.productTitle ?? ""),
      variant: String(variant?.title ?? it.variantTitle ?? ""),
      status,
      recommendation: tracked ? "Tracked — counts are authoritative" : "Enable tracking for accurate stock",
    }
  })
}

// ── recommendations (port of Arjun's dashboardRecommendations) ──────────────────

function buildRecommendations(args: {
  orderCount: number
  lowStockCount: number
  draftCount: number
  campaignCount: number
  customerCount: number
}): string[] {
  const recs: string[] = []
  if (args.orderCount === 0) {
    recs.push("No orders in this window — review acquisition spend and storefront conversion.")
  } else {
    recs.push("Revenue is flowing — confirm fulfillment is keeping pace with order volume.")
  }
  if (args.lowStockCount > 0) {
    recs.push(`${args.lowStockCount} product(s) at/under 5 units — restock the best-sellers before they sell out.`)
  } else {
    recs.push("Inventory looks healthy — no low-stock alerts in this window.")
  }
  if (args.draftCount > 0) {
    recs.push(`${args.draftCount} draft product(s) — publish the ones that are ready to start earning.`)
  }
  if (args.campaignCount === 0) {
    recs.push("No campaign-spend imports found — drop a CSV in data/imports to unlock ROAS / MER / CAC.")
  } else {
    recs.push(`${args.campaignCount} campaign import(s) available — join spend to revenue for blended ROAS.`)
  }
  if (args.customerCount > 0) {
    recs.push("Segment new vs. repeat customers and start a win-back flow for one-time buyers.")
  }
  return recs
}

// ── ingestSnapshot — THE BRAIN: compute the DashboardSnapshot (port of Arjun's refreshDashboard) ──
//
// Pure local derivation. Provider reads come from Shopify Admin API tools and
// pass raw rows in here for cache normalization.
export async function ingestSnapshot(i: {
  orders?: unknown
  products?: unknown
  customers?: unknown
  inventory?: unknown
  rangeDays?: number | string
  focus?: string
  question?: string
  questionId?: string
}) {
  const s = await loadState()
  const orders = asArray(i?.orders)
  const products = asArray(i?.products)
  const customers = asArray(i?.customers)
  const inventory = asArray(i?.inventory)
  const rangeDays = normalizeRange(i?.rangeDays)
  const focus = normalizeFocus(i?.focus ?? s.dashboard.focus)
  const currency = s.connection?.currency ?? "USD"

  // KPIs (revenue = sum(order totals); aov = revenue / orderCount).
  const revenue = round2(orders.reduce((acc, o) => acc + orderTotal(o), 0))
  const orderCount = orders.length
  const aov = orderCount ? round2(revenue / orderCount) : 0
  const productRows = projectProductRows(products)
  const customerRows = projectCustomerRows(customers, currency)
  const inventoryRows = projectInventoryRows(inventory)
  const lowStockCount = productRows.filter((p) => p.inventory <= 5).length
  const draftCount = productRows.filter((p) => p.status === "DRAFT").length
  const campaignRows = await scanImports()

  const snapshot: DashboardSnapshot = {
    fetchedAt: Date.now(),
    focus,
    rangeDays,
    shopDomain: s.connection?.shopDomain ?? "",
    shopName: s.connection?.shopName ?? "",
    currency,
    revenue,
    orderCount,
    aov,
    productCount: products.length,
    customerCount: customers.length,
    inventoryItems: inventory.length,
    lowStockCount,
    trend: buildTrend(orders, rangeDays),
    productRows,
    customerRows,
    inventoryRows,
    campaignRows,
    recommendations: buildRecommendations({
      orderCount,
      lowStockCount,
      draftCount,
      campaignCount: campaignRows.length,
      customerCount: customers.length,
    }),
  }

  const q = questionByID(i?.questionId)
  const lastQuestion = String(i?.question ?? q?.title ?? s.dashboard.lastQuestion ?? "")
  s.dashboard = { focus, rangeDays, lastQuestion, snapshot }
  s.events.unshift({ id: rid("evt"), focus, rangeDays, question: lastQuestion || undefined, createdAt: Date.now() })
  if (s.events.length > 50) s.events.length = 50
  await saveState(s)
  return { ok: true, focus, rangeDays, snapshot }
}

// ── setFocus — re-derive the focused view WITHOUT refetching (port of focus/range normalizers) ──
export async function setFocus(i: {
  focus?: string
  rangeDays?: number | string
  question?: string
  questionId?: string
}) {
  const s = await loadState()
  const q = questionByID(i?.questionId)
  const focus = normalizeFocus(i?.focus ?? q?.focus ?? s.dashboard.focus)
  const rangeDays = normalizeRange(i?.rangeDays ?? s.dashboard.rangeDays)
  const lastQuestion = String(i?.question ?? q?.title ?? s.dashboard.lastQuestion ?? "")
  s.dashboard.focus = focus
  s.dashboard.rangeDays = rangeDays
  s.dashboard.lastQuestion = lastQuestion
  // re-stamp the snapshot's focus/range so the canvas reads the new selection
  if (s.dashboard.snapshot) {
    s.dashboard.snapshot.focus = focus
    s.dashboard.snapshot.rangeDays = rangeDays
  }
  s.events.unshift({ id: rid("evt"), focus, rangeDays, question: lastQuestion || undefined, createdAt: Date.now() })
  if (s.events.length > 50) s.events.length = 50
  await saveState(s)
  return { ok: true, focus, rangeDays, lastQuestion }
}

// ── listQuestions — the static analysis-question catalog (port of dashboardQuestions) ──
export async function listQuestions() {
  return QUESTIONS.map((q) => ({ id: q.id, focus: q.focus, title: q.title, description: q.description }))
}

// ── listEvents — recent dashboard-question history, last 8 (port of dashboardEvents()) ──
export async function listEvents() {
  const s = await loadState()
  return s.events.slice(0, 8).map((e) => ({
    id: e.id,
    focus: e.focus,
    rangeDays: e.rangeDays,
    question: e.question ?? "",
    createdAt: e.createdAt,
  }))
}

// ── campaignImports — list local campaign-spend exports under data/imports ──────
// (direct port of Arjun's campaignImports(root); pure local FS read).
const IMPORT_EXT = new Set([".csv", ".tsv", ".xlsx", ".xls", ".json"])
async function scanImports(): Promise<CampaignRow[]> {
  const dir = importsDir()
  let entries: string[]
  try {
    entries = await readdir(dir)
  } catch {
    return []
  }
  const rows: CampaignRow[] = []
  for (const name of entries.sort()) {
    const ext = path.extname(name).toLowerCase()
    if (!IMPORT_EXT.has(ext)) continue
    let status = "ready"
    try {
      const info = await stat(path.join(dir, name))
      if (info.size === 0) status = "empty"
    } catch {
      status = "unreadable"
    }
    rows.push({
      id: name,
      title: name.replace(/\.[^.]+$/, ""),
      type: ext.replace(".", "").toUpperCase(),
      status,
      use: "Join spend to revenue for ROAS / MER / CAC",
    })
  }
  return rows
}
export async function campaignImports() {
  return scanImports()
}

// ── actionMatrix — the prioritized AI action matrix (direct port of Arjun's aiActionRows) ──
type ActionRow = { id: string; priority: string; area: string; action: string; evidence: string; status: string }
export async function actionMatrix() {
  const s = await loadState()
  const snap = s.dashboard.snapshot
  const rows: ActionRow[] = []
  if (!snap) {
    rows.push({
      id: "no-data",
      priority: "P1",
      area: "Setup",
      action: "Sync the store to populate the dashboard",
      evidence: "No snapshot yet — run a Shopify sync.",
      status: "blocked",
    })
    return rows
  }

  // Revenue review vs zero-orders.
  if (snap.orderCount === 0) {
    rows.push({
      id: "revenue-zero",
      priority: "P1",
      area: "Revenue",
      action: "Investigate why no orders landed in this window",
      evidence: `0 orders over ${snap.rangeDays}d`,
      status: "analysis",
    })
  } else {
    rows.push({
      id: "revenue-review",
      priority: "P3",
      area: "Revenue",
      action: "Review AOV and top products for upsell opportunities",
      evidence: `${snap.orderCount} orders, AOV ${snap.aov} ${snap.currency}`,
      status: "analysis",
    })
  }

  // Inventory risk vs clear.
  if (snap.lowStockCount > 0) {
    rows.push({
      id: "inventory-risk",
      priority: "P1",
      area: "Inventory",
      action: "Restock low/out-of-stock best-sellers (confirmation-gated update)",
      evidence: `${snap.lowStockCount} product(s) at/under 5 units`,
      status: "ready",
    })
  } else {
    rows.push({
      id: "inventory-clear",
      priority: "P4",
      area: "Inventory",
      action: "No restock needed — monitor next sync",
      evidence: "No low-stock alerts",
      status: "done",
    })
  }

  // Campaign-context vs analysis.
  if (snap.campaignRows.length > 0) {
    rows.push({
      id: "campaign-context",
      priority: "P2",
      area: "Campaigns",
      action: "Join campaign spend imports to revenue for blended ROAS",
      evidence: `${snap.campaignRows.length} import(s) in data/imports`,
      status: "ready",
    })
  } else {
    rows.push({
      id: "campaign-missing",
      priority: "P3",
      area: "Campaigns",
      action: "Add a campaign-spend export to data/imports for ROAS context",
      evidence: "No imports found",
      status: "analysis",
    })
  }

  // Customer segments.
  if (snap.customerCount > 0) {
    rows.push({
      id: "customer-segments",
      priority: "P2",
      area: "Customers",
      action: "Build new vs. repeat segments and a win-back flow",
      evidence: `${snap.customerCount} customers in window`,
      status: "ready",
    })
  }
  return rows
}

// ── composeDashboard — compose the Shopify canvas from the snapshot ─────────────
//
// REPLACES Arjun's dashboardArtifactHTML / writeDashboardArtifact. It does NOT
// write the canvas itself (the `binding: compose` executeComposeTool owns canvas
// isolation) — it returns the FULLY-RESOLVED composition spec (KPI strip, trend
// chart, action matrix, recommendation queue, product/customer/campaign tables)
// that the compose tool + skill use to map snapshot data onto the manifest's
// component IDs. ISOLATED to the Shopify canvas only.
export async function composeDashboard(i: { intent?: string }) {
  const intent = String(i?.intent ?? "").trim() || "Shopify store dashboard"
  const s = await loadState()
  const snap = s.dashboard.snapshot
  const currency = snap?.currency ?? s.connection?.currency ?? "USD"
  const actions = await actionMatrix()

  if (!snap) {
    return {
      ok: true,
      intent,
      view: "canvas",
      connected: Boolean(s.connection),
      blocks: [
        { componentId: "display.heading", text: s.connection?.shopName || "Shopify store" },
        {
          componentId: "display.empty-state",
          label: "No snapshot yet — run a Shopify sync (Account → Integrations) to build the dashboard.",
        },
      ],
    }
  }

  return {
    ok: true,
    intent,
    view: "canvas",
    connected: true,
    focus: snap.focus,
    rangeDays: snap.rangeDays,
    blocks: [
      { componentId: "display.heading", text: `${snap.shopName || "Shopify store"} — ${snap.rangeDays}-day view` },
      {
        componentId: "display.kpi-stat",
        group: "kpis",
        stats: [
          { label: "Revenue", value: snap.revenue, currency },
          { label: "Orders", value: snap.orderCount },
          { label: "AOV", value: snap.aov, currency },
          { label: "Low stock", value: snap.lowStockCount },
          { label: "Campaign files", value: snap.campaignRows.length },
          { label: "Customers", value: snap.customerCount },
        ],
      },
      {
        componentId: "layout.section",
        title: "Revenue & orders",
        chart: { type: "line", labels: snap.trend.labels, series: [
          { name: "Revenue", data: snap.trend.revenue },
          { name: "Orders", data: snap.trend.orders },
        ] },
      },
      {
        componentId: "layout.section",
        title: "AI action matrix",
        table: { columns: ["priority", "area", "action", "evidence", "status"], rows: actions },
      },
      {
        componentId: "layout.section",
        title: "AI recommendation queue",
        list: snap.recommendations,
      },
      {
        componentId: "layout.section",
        title: "Product opportunities / risk",
        table: {
          columns: ["title", "status", "inventory", "recommendation"],
          rows: snap.productRows.slice(0, 12),
        },
      },
      {
        componentId: "layout.section",
        title: "Customer signals",
        table: {
          columns: ["title", "orders", "spent", "recommendation"],
          rows: snap.customerRows.slice(0, 12),
        },
      },
      {
        componentId: "layout.section",
        title: "Campaign imports / evidence",
        table: { columns: ["title", "type", "status", "use"], rows: snap.campaignRows },
      },
    ],
  }
}

// listProducts — a LOCAL projection of the last snapshot's productRows, so the
// Products native feature (listTool) + the account product count render instantly
// from state. A live refresh is the sync skill's job (`shopify.sync` or Admin API reads).
export async function listProducts() {
  const s = await loadState()
  if (s.cache?.products?.length) return s.cache.products
  return (s.dashboard.snapshot?.productRows ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    handle: p.handle,
    status: p.status,
    inventory: p.inventory,
    updatedAt: p.updatedAt,
    recommendation: p.recommendation,
  }))
}

// getProduct — detail projection for the Products feature detailTool ({ id }).
export async function getProduct(i: { id?: string }) {
  const s = await loadState()
  const id = String(i?.id ?? "")
  const product = asArray(s.cache?.products).find((p) => String(p.id ?? p.gid ?? p.admin_graphql_api_id ?? "") === id)
  if (product) {
    return {
      ok: true,
      product,
      description: String(product.body_html ?? product.descriptionHtml ?? product.description ?? ""),
      tags: Array.isArray(product.tags) ? product.tags : String(product.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
    }
  }
  const row = (s.dashboard.snapshot?.productRows ?? []).find((p) => p.id === id)
  if (!row) return { ok: false, error: `No product "${id}" in the last snapshot. Run a Shopify sync first.` }
  return { ok: true, product: row }
}

const productSearchQuery = `query ShopifyProductSearch($first: Int!, $after: String, $query: String) {
  products(first: $first, after: $after, query: $query) {
    nodes {
      id
      title
      handle
      status
      vendor
      productType
      tags
      totalInventory
      updatedAt
      descriptionHtml
      featuredImage { url }
      variants(first: 50) {
        nodes {
          id
          title
          sku
          price
          compareAtPrice
          inventoryQuantity
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`

const productSearchPageSize = 250
const productSearchMaxPages = 40
const fullSyncPageSize = 250
const fullSyncMaxPages = 80

function searchTokens(query: unknown) {
  return String(query ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function shopifyProductQuery(query: unknown) {
  const value = String(query ?? "").trim()
  return value && /^[A-Za-z0-9\s]+$/.test(value) && !/^\d+$/.test(value) ? value : null
}

function productSearchText(product: Record<string, unknown>) {
  const variants = asArray(asRecord(product.variants).nodes)
  return [
    product.id,
    product.title,
    product.vendor,
    product.status,
    product.productType,
    product.handle,
    ...(Array.isArray(product.tags) ? product.tags : []),
    ...variants.flatMap((variant) => [variant.id, variant.sku, variant.title]),
  ]
    .map((value) => String(value ?? "").toLowerCase())
    .join(" ")
}

function normalizeGraphqlProduct(product: Record<string, unknown>) {
  const imageUrl = String(asRecord(product.featuredImage).url ?? "")
  return {
    ...product,
    body_html: product.descriptionHtml,
    product_type: product.productType,
    updated_at: product.updatedAt,
    ...(imageUrl ? { image: { src: imageUrl } } : {}),
    variants: asArray(asRecord(product.variants).nodes).map((variant) => ({
      ...variant,
      inventory_quantity: variant.inventoryQuantity,
      compare_at_price: variant.compareAtPrice,
    })),
  }
}

async function shopifyGraphqlData(creds: ShopifyCreds, query: string, variables: Record<string, unknown>) {
  const res = await fetch(`https://${creds.shopDomain}/admin/api/${creds.apiVersion}/graphql.json`, {
    method: "POST",
    headers: { "X-Shopify-Access-Token": creds.accessToken, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  })
  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok || (Array.isArray(payload.errors) && payload.errors.length > 0)) {
    const errors = Array.isArray(payload.errors)
      ? payload.errors.map((item) => String(asRecord(item).message ?? item)).filter(Boolean)
      : []
    throw new Error(errors[0] ?? `Shopify GraphQL returned ${res.status}. Check the shop domain, app credentials, and approved Admin API scopes.`)
  }
  return asRecord(payload.data)
}

async function searchProductPages(
  creds: ShopifyCreds,
  tokens: string[],
  limit: number,
  query: string | null,
  after?: string,
  found: Record<string, unknown>[] = [],
  pages = 0,
): Promise<{ products: Record<string, unknown>[]; pages: number; complete: boolean }> {
  const data = await shopifyGraphqlData(creds, productSearchQuery, { first: productSearchPageSize, after: after || null, query })
  const products = asArray(asRecord(data.products).nodes)
  const matches = tokens.length ? products.filter((product) => tokens.every((token) => productSearchText(product).includes(token))) : products
  const next = [...found, ...matches].slice(0, limit)
  const pageInfo = asRecord(asRecord(data.products).pageInfo)
  const cursor = String(pageInfo.endCursor ?? "")
  const hasNextPage = Boolean(pageInfo.hasNextPage) && cursor && pages + 1 < productSearchMaxPages && next.length < limit
  if (hasNextPage) return searchProductPages(creds, tokens, limit, query, cursor, next, pages + 1)
  return {
    products: next,
    pages: pages + 1,
    complete: !Boolean(pageInfo.hasNextPage) || !cursor,
  }
}

export async function searchProducts(i: { __credentials?: Record<string, string>; query?: string; first?: number | string }) {
  const creds = await resolveShopifyCreds(i).catch((error) => ({ error: error instanceof Error ? error.message : String(error) }))
  if (creds && "error" in creds) return { ok: false, error: creds.error, actionRequired: "Reconnect Shopify with valid app Client ID and Secret." }
  if (!creds) return { ok: false, error: "not_connected", actionRequired: "Connect a Shopify store in the Account tab first." }
  const limit = Math.max(1, Math.min(productSearchPageSize * productSearchMaxPages, Math.round(num(i?.first || productSearchPageSize))))
  const result = await searchProductPages(creds, searchTokens(i?.query), limit, shopifyProductQuery(i?.query))
  return {
    ok: true,
    products: result.products.map(normalizeGraphqlProduct),
    searchedPages: result.pages,
    complete: result.complete,
    limit,
  }
}

// ── syncShopify — LIVE pull from the real Shopify Admin API ─────────────────────
//
// Uses the store's own Shopify app client credentials or legacy Admin API token. The engine injects the user's
// stored, per-account credentials as `inputs.__credentials` (set by the Account
// tab's Connect form → shopify.connect → plugin-creds vault). Client secrets and
// minted access tokens stay backend-only. This replaces the mock/sample data: it fetches the shop,
// products, orders and customers, then runs the existing snapshot brain.

async function shopifyRest(creds: ShopifyCreds, restPath: string): Promise<Record<string, unknown>> {
  const res = await fetch(`https://${creds.shopDomain}/admin/api/${creds.apiVersion}/${restPath}`, {
    headers: { "X-Shopify-Access-Token": creds.accessToken, "Content-Type": "application/json" },
  })
  if (!res.ok) {
    const body = await res.text().catch(() => "")
    throw new Error(`Shopify API ${res.status} ${res.statusText}${body ? `: ${body.slice(0, 200)}` : ""}`)
  }
  return (await res.json().catch(() => ({}))) as Record<string, unknown>
}

const fullCatalogQuery = `query ShopifyFullCatalog($first: Int!, $after: String) {
  products(first: $first, after: $after) {
    nodes {
      id
      title
      handle
      status
      vendor
      productType
      tags
      totalInventory
      updatedAt
      descriptionHtml
      featuredImage { url }
      variants(first: 50) {
        nodes {
          id
          title
          sku
          price
          compareAtPrice
          inventoryQuantity
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`

const fullOrdersQuery = `query ShopifyFullOrders($first: Int!, $after: String) {
  orders(first: $first, after: $after, sortKey: CREATED_AT, reverse: true) {
    nodes {
      id
      createdAt
      displayFulfillmentStatus
      discountCodes
      billingAddress { country province provinceCode }
      totalPriceSet { shopMoney { amount currencyCode } }
      totalDiscountsSet { shopMoney { amount currencyCode } }
      totalShippingPriceSet { shopMoney { amount currencyCode } }
      totalTaxSet { shopMoney { amount currencyCode } }
      lineItems(first: 50) {
        nodes {
          title
          quantity
          discountedTotalSet { shopMoney { amount currencyCode } }
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`

const fullCustomersQuery = `query ShopifyFullCustomers($first: Int!, $after: String) {
  customers(first: $first, after: $after) {
    nodes {
      id
      displayName
      firstName
      lastName
      email
      numberOfOrders
      amountSpent { amount currencyCode }
    }
    pageInfo { hasNextPage endCursor }
  }
}`

const accessScopesQuery = `query ShopifyAccessScopes {
  currentAppInstallation {
    accessScopes { handle }
  }
}`

const fullSyncRequiredScopes = ["read_products", "read_orders", "read_all_orders", "read_customers"]

async function shopifyAccessScopes(creds: ShopifyCreds) {
  const data = await shopifyGraphqlData(creds, accessScopesQuery, {})
  return asArray(asRecord(data.currentAppInstallation).accessScopes)
    .map((scope) => String(scope.handle ?? "").trim())
    .filter(Boolean)
}

const missingFullSyncScopes = (scopes: string[]) => fullSyncRequiredScopes.filter((scope) => !scopes.includes(scope))

async function shopifyGraphqlPages(
  creds: ShopifyCreds,
  query: string,
  rootKey: "products" | "orders" | "customers",
  after?: string,
  pages: Record<string, unknown>[][] = [],
): Promise<{ rows: Record<string, unknown>[]; pages: number; complete: boolean }> {
  const data = await shopifyGraphqlData(creds, query, { first: fullSyncPageSize, after: after || null })
  const root = asRecord(data[rootKey])
  const rows = asArray(root.nodes)
  const pageInfo = asRecord(root.pageInfo)
  const cursor = String(pageInfo.endCursor ?? "")
  const nextPages = [...pages, rows]
  if (Boolean(pageInfo.hasNextPage) && cursor && nextPages.length < fullSyncMaxPages) {
    return shopifyGraphqlPages(creds, query, rootKey, cursor, nextPages)
  }
  return {
    rows: nextPages.flat(),
    pages: nextPages.length,
    complete: !Boolean(pageInfo.hasNextPage) || !cursor,
  }
}

export async function syncShopify(i: { __credentials?: Record<string, string>; rangeDays?: number | string; focus?: string }) {
  const creds = await resolveShopifyCreds(i).catch((error) => ({ error: error instanceof Error ? error.message : String(error) }))
  if (creds && "error" in creds) {
    return {
      ok: false,
      error: creds.error,
      actionRequired:
        "Check the .myshopify.com domain, app installation, Client ID/Secret, and approved Admin API scopes.",
    }
  }
  if (!creds) {
    return {
      ok: false,
      error: "not_connected",
      actionRequired:
        "Open the Account tab and connect your Shopify store: enter the .myshopify.com domain, Shopify app Client ID, and Client Secret.",
    }
  }
  try {
    const shopResp = (await shopifyRest(creds, "shop.json").catch(() => ({}))) as { shop?: Record<string, unknown> }
    const shop = shopResp.shop ?? {}
    const shopName = String(shop.name ?? "") || creds.shopDomain
    await setConnectionMeta({ shopName, shopDomain: creds.shopDomain, currency: String(shop.currency ?? "USD") })
    const accessScopes = await shopifyAccessScopes(creds).catch(() => undefined)
    const missingScopes = accessScopes ? missingFullSyncScopes(accessScopes) : []
    if (missingScopes.length) {
      return {
        ok: false,
        error: `Shopify app is missing required Admin API scopes for full-store sync: ${missingScopes.join(", ")}.`,
        actionRequired:
          "Approve the required scopes in the Shopify app, including read_all_orders for complete order history, then reconnect and refresh.",
        scopes: { required: fullSyncRequiredScopes, available: accessScopes, missing: missingScopes },
      }
    }

    const [productsPage, ordersPage, customersPage] = await Promise.all([
      shopifyGraphqlPages(creds, fullCatalogQuery, "products"),
      shopifyGraphqlPages(creds, fullOrdersQuery, "orders"),
      shopifyGraphqlPages(creds, fullCustomersQuery, "customers"),
    ])

    // REST products carry inventory on each variant — fold to a per-product total
    // so the snapshot and product UI read one normalized shape.
    const mappedProducts = productsPage.rows.map(normalizeGraphqlProduct)
    const storefrontHost = String(shop.domain ?? shop.myshopify_domain ?? creds.shopDomain).replace(/^https?:\/\//, "").split("/")[0] ?? creds.shopDomain

    const result = await ingestSnapshot({
      products: mappedProducts,
      orders: ordersPage.rows,
      customers: customersPage.rows,
      inventory: [],
      rangeDays: 730,
      focus: i?.focus,
    })
    const state = await loadState()
    state.cache = {
      fetchedAt: Date.now(),
      shop: {
        name: shopName,
        myshopifyDomain: creds.shopDomain,
        currencyCode: String(shop.currency ?? "USD"),
        url: `https://${storefrontHost}`,
        primaryDomain: { url: `https://${storefrontHost}` },
      },
      products: mappedProducts,
      orders: ordersPage.rows,
      customers: customersPage.rows,
      pages: { products: productsPage.pages, orders: ordersPage.pages, customers: customersPage.pages },
      complete: productsPage.complete && ordersPage.complete && customersPage.complete,
    }
    await saveState(state)
    return {
      ...result,
      connected: true,
      shopDomain: creds.shopDomain,
      shopName,
      counts: { products: mappedProducts.length, orders: ordersPage.rows.length, customers: customersPage.rows.length },
      pages: { products: productsPage.pages, orders: ordersPage.pages, customers: customersPage.pages },
      complete: productsPage.complete && ordersPage.complete && customersPage.complete,
      scopes: accessScopes ? { required: fullSyncRequiredScopes, available: accessScopes, missing: [] } : undefined,
    }
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
      actionRequired:
        "Check the .myshopify.com domain, app installation, Client ID/Secret, and approved Admin API scopes.",
    }
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  LIVE DASHBOARD — Arun's snapshot engine (./shopify-data.ts), tool/MCP-driven.
//
//  Credentials are NOT managed here: the host synthesizes shopify.connect /
//  list_credentials / select_credential / delete_credential from Accounts/login.md
//  (multi-store + active selection, in plugin-creds.json) and injects the ACTIVE
//  store's { shopDomain, clientId, clientSecret } into every script tool as
//  `__credentials`. This tool mints/refreshes the short-lived Admin access token
//  on the backend before calling Shopify.
// ════════════════════════════════════════════════════════════════════════════

// shopify.dashboard — THE live dashboard payload (Arun's ShopifyDashboardSnapshot)
// for the ACTIVE store + the given filters. This is what the native Dashboard view
// renders, so the dashboard's data is owned by the plugin runtime (AI-/tool-driven).
export async function dashboard(i?: {
  __credentials?: Record<string, string>
  fulfillmentStatus?: string
  billingRegion?: string
  period?: string
  rangeDays?: number
  startDate?: string
  endDate?: string
  fresh?: boolean
}) {
  const filters: ShopifyDashboardFilters = {
    fulfillmentStatus: i?.fulfillmentStatus,
    billingRegion: i?.billingRegion,
    period: i?.period,
    rangeDays: i?.rangeDays,
    startDate: i?.startDate,
    endDate: i?.endDate,
  }
  const state = await loadState()
  if (!i?.fresh && state.cache) {
    const shop = asRecord(state.cache.shop)
    const shopDomain = state.connection?.shopDomain ?? String(shop.myshopifyDomain ?? shop.myshopify_domain ?? "")
    if (shopDomain) {
      return {
        ok: true,
        snapshot: buildShopifyDashboardSnapshotFromData({
          connection: {
            shopDomain,
            shopName: state.connection?.shopName ?? String(shop.name ?? shopDomain),
            apiVersion: undefined,
            tokenLast4: "",
          },
          filters,
          now: state.cache.fetchedAt,
          data: { shop, orders: { nodes: state.cache.orders } },
          syncStatus: { apiPages: state.cache.pages.orders, complete: state.cache.complete },
        }),
      }
    }
  }
  const creds = await resolveShopifyCreds(i ?? {}).catch(async (error) => {
    const snapshot = await loadShopifyDashboardSnapshot({ filters })
    return { error: error instanceof Error ? error.message : String(error), snapshot }
  })
  if (creds && "snapshot" in creds) return { ok: true, snapshot: { ...creds.snapshot, connectionIssue: creds.error } }
  const snapshot = await loadShopifyDashboardSnapshot({
    connection: creds ? { shopDomain: creds.shopDomain, accessToken: creds.accessToken, apiVersion: creds.apiVersion } : undefined,
    filters,
  })
  return { ok: true, snapshot }
}

// ════════════════════════════════════════════════════════════════════════════
//  SHOPIFY ADMIN API TOOLS (the "MCP tools for the Shopify endpoints")
//  Generic, token-backed proxies the AI can call against the ACTIVE store. Both
//  read the injected active credential — never a token from the model.
// ════════════════════════════════════════════════════════════════════════════

// shopify.admin_graphql — run an Admin API GraphQL query/mutation against the active store.
export async function adminGraphql(i: {
  __credentials?: Record<string, string>
  query?: string
  variables?: unknown
  confirmed?: boolean
  dryRun?: boolean
}) {
  const creds = await resolveShopifyCreds(i).catch((error) => ({ error: error instanceof Error ? error.message : String(error) }))
  if (creds && "error" in creds) return { ok: false, error: creds.error, actionRequired: "Reconnect Shopify with valid app Client ID and Secret." }
  if (!creds) return { ok: false, error: "not_connected", actionRequired: "Connect a Shopify store in the Account tab first." }
  const query = String(i?.query ?? "").trim()
  if (!query) return { ok: false, error: "Provide a GraphQL query string." }
  // `variables` arrives as a JSON object string (the folder schema coerces non-scalar
  // inputs to strings); accept a real object too for programmatic callers.
  let variables: Record<string, unknown> = {}
  if (typeof i?.variables === "string" && i.variables.trim()) {
    try {
      variables = JSON.parse(i.variables) as Record<string, unknown>
    } catch {
      return { ok: false, error: "variables must be a JSON object string." }
    }
  } else if (i?.variables && typeof i.variables === "object") {
    variables = i.variables as Record<string, unknown>
  }
  const write = /\bmutation\b/i.test(query)
  if (write && i?.dryRun) {
    return { ok: true, submitted: false, query, variables: redactSecrets(variables) }
  }
  if (write && !i?.confirmed) {
    return {
      ok: false,
      submitted: false,
      error: "Shopify Admin GraphQL mutation was not sent because write confirmation is required.",
      actionRequired: "Set confirmed: true only after the user approves the exact Shopify GraphQL mutation and variables.",
    }
  }
  try {
    const res = await fetch(`https://${creds.shopDomain}/admin/api/${creds.apiVersion}/graphql.json`, {
      method: "POST",
      headers: { "X-Shopify-Access-Token": creds.accessToken, "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
    })
    const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (!res.ok || (Array.isArray(payload.errors) && payload.errors.length > 0)) {
      const errors = Array.isArray(payload.errors)
        ? payload.errors.map((item) => String(asRecord(item).message ?? item)).filter(Boolean)
        : []
      return {
        ok: false,
        submitted: write,
        status: res.status,
        errors: payload.errors ?? null,
        error: errors[0] ?? `Shopify GraphQL returned ${res.status}. Check the shop domain, app credentials, and approved Admin API scopes.`,
      }
    }
    return { ok: true, submitted: write, data: payload.data ?? null }
  } catch (e) {
    return { ok: false, submitted: write, error: e instanceof Error ? e.message : String(e) }
  }
}

// shopify.admin_rest — GET an Admin API REST resource (e.g. "products.json?limit=10").
export async function adminRest(i: { __credentials?: Record<string, string>; path?: string; credentialId?: string }) {
  const creds = await resolveShopifyCreds(i).catch((error) => ({ error: error instanceof Error ? error.message : String(error) }))
  if (creds && "error" in creds) return { ok: false, error: creds.error, actionRequired: "Reconnect Shopify with valid app Client ID and Secret." }
  if (!creds) return { ok: false, error: "not_connected", actionRequired: "Connect a Shopify store in the Account tab first." }
  const restPath = String(i?.path ?? "").trim().replace(/^\/+/, "")
  if (!restPath) return { ok: false, error: "Provide a REST path, e.g. products.json?limit=10." }
  try {
    const data = await shopifyRest(creds, restPath)
    return { ok: true, data }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

function adminRequestMethod(value: unknown) {
  const method = String(value ?? "GET").trim().toUpperCase()
  return ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method) ? method : ""
}

function adminRequestPath(value: unknown) {
  const restPath = String(value ?? "").trim().replace(/^\/+/, "")
  if (!restPath) return { ok: false as const, error: "Provide a REST path, e.g. products.json?limit=10." }
  if (/^https?:\/\//i.test(restPath)) return { ok: false as const, error: "Use a relative Shopify Admin REST path so the token is only sent to the connected shop." }
  if (restPath.includes("../")) return { ok: false as const, error: "REST path cannot contain parent directory traversal." }
  return { ok: true as const, value: restPath.replace(/^admin\/api\/[^/]+\//, "") }
}

export async function adminRequest(i: {
  __credentials?: Record<string, string>
  method?: string
  path?: string
  params?: unknown
  body?: unknown
  confirmed?: boolean
  dryRun?: boolean
  credentialId?: string
}) {
  const creds = await resolveShopifyCreds(i).catch((error) => ({ error: error instanceof Error ? error.message : String(error) }))
  if (creds && "error" in creds) return { ok: false, error: creds.error, actionRequired: "Reconnect Shopify with valid app Client ID and Secret." }
  if (!creds) return { ok: false, error: "not_connected", actionRequired: "Connect a Shopify store in the Account tab first." }
  const method = adminRequestMethod(i?.method)
  if (!method) return { ok: false, error: "method must be GET, POST, PUT, PATCH, or DELETE." }
  const path = adminRequestPath(i?.path)
  if (!path.ok) return { ok: false, error: path.error }
  const params = parseRecord(i?.params, "params")
  if (!params.ok) return { ok: false, error: params.error }
  const body = parseRecord(i?.body, "body")
  if (!body.ok) return { ok: false, error: body.error }
  const url = new URL(`https://${creds.shopDomain}/admin/api/${creds.apiVersion}/${path.value}`)
  Object.entries(params.value).forEach(([key, value]) => {
    if (value !== undefined && value !== null) url.searchParams.set(key, typeof value === "string" ? value : JSON.stringify(value))
  })
  if (method !== "GET" && i?.dryRun) return { ok: true, submitted: false, method, path: path.value, body: redactSecrets(body.value) }
  if (method !== "GET" && !i?.confirmed) {
    return {
      ok: false,
      submitted: false,
      method,
      path: path.value,
      error: "Shopify Admin REST write was not sent because write confirmation is required.",
      actionRequired: "Set confirmed: true only after the user approves the exact Shopify REST request.",
    }
  }
  const res = await fetch(url, {
    method,
    headers: { "X-Shopify-Access-Token": creds.accessToken, "Content-Type": "application/json" },
    body: method === "GET" || method === "DELETE" ? undefined : JSON.stringify(body.value),
  })
  const text = await res.text()
  const data = text ? await Promise.resolve().then(() => JSON.parse(text) as unknown).catch(() => ({ body: text })) : {}
  return {
    ok: res.ok,
    submitted: method !== "GET",
    status: res.status,
    method,
    path: path.value,
    data: redactSecrets(data),
  }
}
