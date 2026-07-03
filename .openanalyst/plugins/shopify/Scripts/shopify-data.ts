// shopify/scripts/shopify-data.ts — Shopify Admin GraphQL client + dashboard snapshot
// builder. Ported VERBATIM from Arun's origin/arun-OA
// packages/app/src/services/shopify-app.ts, with the browser/app-only layer removed:
// no localStorage, no RuntimePluginApp descriptor, no PluginPageView/shopifyAppView.
// The connection (shop domain + Admin API token) is supplied by the caller from the
// plugin credential vault (credentials.ts), so the same engine that drove Arun's
// dashboard now runs inside the plugin runtime and is driven by tools + MCP.

export const SHOPIFY_APP_ID = "shopify"

const DEFAULT_SHOPIFY_API_VERSION = "2026-04"
const SHOPIFY_DASHBOARD_RANGE_DAYS = 730
const SHOPIFY_ALL_FILTER_VALUE = "all"
const SHOPIFY_ORDER_PAGE_SIZE = 250
const SHOPIFY_MAX_ORDER_PAGES = 80
export const SHOPIFY_ALL_PERIOD_VALUE = "all_data"
export const SHOPIFY_DEFAULT_PERIOD_VALUE = SHOPIFY_ALL_PERIOD_VALUE
export const SHOPIFY_CUSTOM_PERIOD_VALUE = "custom"

export const SHOPIFY_FULFILLMENT_STATUS_OPTIONS = [
  { value: SHOPIFY_ALL_FILTER_VALUE, label: "All" },
  { value: "fulfilled", label: "Fulfilled" },
  { value: "unfulfilled", label: "Unfulfilled" },
  { value: "partial", label: "Partial" },
  { value: "shipped", label: "Shipped" },
  { value: "unshipped", label: "Unshipped" },
  { value: "scheduled", label: "Scheduled" },
  { value: "on_hold", label: "On hold" },
]

export const SHOPIFY_PERIOD_OPTIONS = [
  { value: SHOPIFY_ALL_PERIOD_VALUE, label: "All data" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last_week", label: "Last week" },
  { value: "last_7_days", label: "Last 7 days" },
  { value: "last_month", label: "Last month" },
  { value: "this_month", label: "This month" },
  { value: SHOPIFY_CUSTOM_PERIOD_VALUE, label: "Custom" },
]

const SHOPIFY_DEFAULT_SECTION_ORDER: ShopifyDashboardSectionID[] = [
  "sync-status",
  "order-health",
  "trend",
  "revenue-mix",
  "item-sales",
  "geography",
  "fulfillment",
  "growth-drivers",
  "attention",
  "discount-codes",
]

const SHOPIFY_COMPLETE_FULFILLMENT_STATUSES = new Set(["fulfilled", "shipped"])

export type ShopifyConnection = {
  connected: true
  shopDomain: string
  apiVersion: string
  shopName: string
  email?: string
  planName?: string
  tokenLast4: string
  connectedAt: number
}

type ShopifyConnectionRecord = ShopifyConnection & {
  accessToken: string
}

export type ShopifyConnectionInput = {
  shopDomain: string
  accessToken: string
  apiVersion?: string | null
  fetchImpl?: typeof fetch
  now?: number
}

/** A resolved credential from the vault — shop domain + Admin API token. */
export type ShopifyConnectionLike = {
  shopDomain: string
  accessToken: string
  apiVersion?: string | null
  shopName?: string
  tokenLast4?: string
}

export type ShopifyDashboardInput = {
  connection?: ShopifyConnectionLike
  fetchImpl?: typeof fetch
  filters?: ShopifyDashboardFilters
  now?: number
  sections?: ShopifyDashboardSectionID[]
}

export type ShopifyCachedDashboardInput = {
  connection: Omit<ShopifyConnectionLike, "accessToken"> & { accessToken?: string }
  data: Record<string, unknown>
  filters?: ShopifyDashboardFilters
  now?: number
  sections?: ShopifyDashboardSectionID[]
  syncStatus?: {
    apiPages?: number
    complete?: boolean
  }
}

export type ShopifyDashboardFilters = {
  fulfillmentStatus?: string
  billingRegion?: string
  period?: string
  rangeDays?: number
  startDate?: string
  endDate?: string
}

export type ShopifyDashboardSectionID =
  | "trend"
  | "breakdown"
  | "sync-status"
  | "merchant-signals"
  | "order-health"
  | "revenue-mix"
  | "item-sales"
  | "geography"
  | "fulfillment"
  | "growth-drivers"
  | "attention"
  | "discount-codes"

export type ShopifyDashboardViewConfig = {
  layoutLocked: boolean
  sections: ShopifyDashboardSectionID[]
  updatedAt?: number
}

export class ShopifyConnectionError extends Error {
  actionRequired?: string
  status?: number

  constructor(input: { message: string; actionRequired?: string; status?: number }) {
    super(input.message)
    this.name = "ShopifyConnectionError"
    this.actionRequired = input.actionRequired
    this.status = input.status
  }
}

export type ShopifyDashboardSnapshot = {
  connected: boolean
  shopDomain?: string
  shopName?: string
  storefrontUrl?: string
  storefrontIconUrl?: string
  tokenLast4?: string
  connectionIssue?: string
  refreshedAt: number
  metrics: Array<{
    key: string
    label: string
    value: string
    note: string
  }>
  orderTrend: {
    labels: string[]
    values: number[]
  }
  itemSales: Array<{
    title: string
    sales: string
    units: number
    share: number
  }>
  discountCodes: Array<{
    code: string
    orders: number
    amount: string
    share: number
  }>
  fulfillmentBreakdown: Array<{
    status: string
    orders: number
    share: number
  }>
  geography: Array<{
    region: string
    sales: string
    orders: number
    share: number
  }>
  filterOptions: {
    billingRegions: string[]
  }
  viewConfig: ShopifyDashboardViewConfig
  revenueComposition: Array<{
    label: string
    value: string
    share: number
  }>
  merchantSignals: Array<{
    label: string
    value: string
    note: string
    tone: "good" | "neutral" | "warning"
  }>
  orderHealth: Array<{
    label: string
    value: string
    note: string
    share: number
    tone: "good" | "neutral" | "warning"
  }>
  growthDrivers: Array<{
    label: string
    value: string
    note: string
  }>
  syncStatus: {
    apiPages: number
    complete: boolean
    ordersLoaded: number
    ordersMatched: number
  }
  attentionItems: Array<{
    title: string
    detail: string
    tone: "good" | "neutral" | "warning"
  }>
  salesBreakdown: Array<{
    label: string
    value: string
  }>
}

const connectionQuery = "query ShopifyConnection { shop { name email myshopifyDomain plan { displayName } } }"
const dashboardQuery = `
query ShopifyDashboard($query: String!, $cursor: String) {
  shop {
    name
    myshopifyDomain
    currencyCode
    url
    primaryDomain {
      url
    }
  }
  orders(first: ${SHOPIFY_ORDER_PAGE_SIZE}, after: $cursor, query: $query, sortKey: CREATED_AT, reverse: true) {
    pageInfo {
      hasNextPage
      endCursor
    }
    nodes {
      createdAt
      displayFulfillmentStatus
      discountCodes
      billingAddress {
        country
        province
        provinceCode
      }
      totalPriceSet {
        shopMoney {
          amount
          currencyCode
        }
      }
      totalDiscountsSet {
        shopMoney {
          amount
          currencyCode
        }
      }
      totalShippingPriceSet {
        shopMoney {
          amount
          currencyCode
        }
      }
      totalTaxSet {
        shopMoney {
          amount
          currencyCode
        }
      }
      lineItems(first: 20) {
        nodes {
          title
          quantity
          discountedTotalSet {
            shopMoney {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
}
`

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return value as Record<string, unknown>
}

function records(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return []
  return value.map(record).filter((item) => Object.keys(item).length > 0)
}

function stringValue(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback
}

function numberValue(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value !== "string") return 0
  const next = Number(value)
  return Number.isFinite(next) ? next : 0
}

function stringList(value: unknown) {
  if (Array.isArray(value)) return value.map((item) => stringValue(item)).filter(Boolean)
  const single = stringValue(value)
  return single ? [single] : []
}

function json(value: unknown) {
  try {
    return JSON.parse(String(value)) as unknown
  } catch {
    return undefined
  }
}

function normalizeShopDomain(value: string) {
  const trimmed = value.trim()
  if (!trimmed) throw new ShopifyConnectionError({ message: "Provide a Shopify shop domain such as example.myshopify.com." })
  const host = URL.canParse(trimmed)
    ? new URL(trimmed).host.replace(/^admin\./, "").toLowerCase()
    : trimmed.split("/")[0]?.replace(/^admin\./, "").toLowerCase()
  if (host === "admin.shopify.com") {
    throw new ShopifyConnectionError({
      message:
        "Use the store's exact .myshopify.com domain from Shopify Admin -> Settings -> Domains. The admin.shopify.com store handle is not always the Admin API shop domain.",
    })
  }
  if (!host?.endsWith(".myshopify.com")) {
    throw new ShopifyConnectionError({
      message: "Use the store's exact .myshopify.com domain from Shopify Admin -> Settings -> Domains.",
      actionRequired: "Copy the .myshopify.com domain, not the custom storefront domain.",
    })
  }
  return host
}

function normalizeStorefrontUrl(value: string) {
  if (!URL.canParse(value)) return ""
  const url = new URL(value)
  if (url.protocol !== "https:" && url.protocol !== "http:") return ""
  url.pathname = ""
  url.search = ""
  url.hash = ""
  return url.toString().replace(/\/$/, "")
}

function normalizeShopifyAccessToken(value: string) {
  return value.trim().replace(/^bearer\s+/i, "")
}

export function validateShopifyAdminAccessToken(value: string) {
  const token = normalizeShopifyAccessToken(value)
  if (!token) {
    return {
      ok: false as const,
      error: "Provide a Shopify Admin API access token.",
      actionRequired:
        "Paste the token from Shopify Admin -> Settings -> Apps and sales channels -> Develop apps -> your app -> API credentials.",
    }
  }
  if (/^(atkn_|shpss_)/i.test(token)) {
    return {
      ok: false as const,
      error: "This does not look like a Shopify Admin API access token.",
      actionRequired:
        "Use an Admin API access token. Do not use app automation tokens, Client ID, or Client Secret values.",
    }
  }
  if (/^shp(at|ua)_/.test(token) || /^[A-Za-z0-9_-]{24,}$/.test(token)) return { ok: true as const, token }
  return {
    ok: false as const,
    error: "This does not look like a Shopify Admin API access token.",
    actionRequired:
      "Use an Admin API access token. Do not use app automation tokens, Client ID, or Client Secret values.",
  }
}

function requireShopifyAdminAccessToken(value: string) {
  const token = validateShopifyAdminAccessToken(value)
  if (token.ok) return token.token
  throw new ShopifyConnectionError({ message: token.error, actionRequired: token.actionRequired })
}

function normalizeApiVersion(value?: string | null) {
  const version = stringValue(value, DEFAULT_SHOPIFY_API_VERSION)
  if (/^\d{4}-\d{2}$/.test(version) || version === "unstable") return version
  throw new ShopifyConnectionError({ message: "Use a Shopify API version such as 2026-04." })
}

function graphqlUrl(shopDomain: string, apiVersion: string) {
  return `https://${shopDomain}/admin/api/${apiVersion}/graphql.json`
}

function graphqlErrorMessage(payload: Record<string, unknown>, status: number) {
  const errors = Array.isArray(payload.errors)
    ? payload.errors.map((item) => stringValue(record(item).message) || stringValue(item)).filter(Boolean)
    : []
  return errors[0] ?? stringValue(payload.error, `Shopify returned ${status}.`)
}

async function shopifyGraphql(input: {
  shopDomain: string
  apiVersion: string
  accessToken: string
  query: string
  variables?: Record<string, unknown>
  fetchImpl?: typeof fetch
}) {
  const response = await (input.fetchImpl ?? fetch)(graphqlUrl(input.shopDomain, input.apiVersion), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": input.accessToken,
    },
    body: JSON.stringify({ query: input.query, variables: input.variables ?? {} }),
  })
  const payload = record(json(await response.text()) ?? {})
  if (!response.ok) {
    throw new ShopifyConnectionError({
      message: graphqlErrorMessage(payload, response.status),
      status: response.status,
    })
  }
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    throw new ShopifyConnectionError({ message: graphqlErrorMessage(payload, response.status) })
  }
  return record(payload.data)
}

/**
 * Verify an Admin API token against the store and return its public profile (shop
 * name / plan / domain). Throws ShopifyConnectionError on a bad domain or token.
 * The caller persists the token via the credential vault — this only validates +
 * describes, so no secret is written here.
 */
export async function describeShopifyStore(input: ShopifyConnectionInput): Promise<{
  shopDomain: string
  apiVersion: string
  shopName: string
  email?: string
  planName?: string
  tokenLast4: string
}> {
  const shopDomain = normalizeShopDomain(input.shopDomain)
  const apiVersion = normalizeApiVersion(input.apiVersion)
  const accessToken = requireShopifyAdminAccessToken(input.accessToken)
  const data = await shopifyGraphql({ shopDomain, apiVersion, accessToken, query: connectionQuery, fetchImpl: input.fetchImpl })
  const shop = record(data.shop)
  return {
    shopDomain,
    apiVersion,
    shopName: stringValue(shop.name, shopDomain),
    email: stringValue(shop.email),
    planName: stringValue(record(shop.plan).displayName),
    tokenLast4: accessToken.slice(-4),
  }
}

export function disconnectedShopifySnapshot(
  refreshedAt = Date.now(),
  viewConfig: ShopifyDashboardViewConfig = {
    layoutLocked: false,
    sections: SHOPIFY_DEFAULT_SECTION_ORDER,
  },
  input?: { connection?: ShopifyConnectionRecord; issue?: string },
): ShopifyDashboardSnapshot {
  return {
    connected: false,
    shopDomain: input?.connection?.shopDomain,
    shopName: input?.connection?.shopName,
    tokenLast4: input?.connection?.tokenLast4,
    connectionIssue: input?.issue,
    refreshedAt,
    metrics: [
      { key: "gross-sales", label: "Gross Sales", value: "--", note: "Awaiting live data" },
      { key: "orders", label: "Orders", value: "--", note: "No store connected" },
      { key: "aov", label: "AOV", value: "--", note: "Sync required" },
      { key: "units", label: "Units Sold", value: "--", note: "Sync required" },
      { key: "discounts", label: "Discounts", value: "--", note: "Sync required" },
    ],
    orderTrend: {
      labels: ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
      values: [],
    },
    itemSales: [],
    discountCodes: [],
    fulfillmentBreakdown: [],
    geography: [],
    filterOptions: {
      billingRegions: [],
    },
    viewConfig,
    revenueComposition: [],
    merchantSignals: [],
    orderHealth: [],
    growthDrivers: [],
    syncStatus: {
      apiPages: 0,
      complete: false,
      ordersLoaded: 0,
      ordersMatched: 0,
    },
    attentionItems: [
      {
        title: input?.issue ? "Update Shopify connection" : "Connect Shopify",
        detail: input?.issue ?? "Add a store domain plus Shopify app Client ID and Client Secret to load live commerce signals.",
        tone: input?.issue ? "warning" : "neutral",
      },
    ],
    salesBreakdown: [
      { label: "Gross Sales", value: "--" },
      { label: "Discounts", value: "--" },
      { label: "Shipping charges", value: "--" },
      { label: "Sales taxes", value: "--" },
    ],
  }
}

function shopifyDashboardLoadIssue(error: unknown) {
  if (error instanceof ShopifyConnectionError) return error.message
  if (error instanceof TypeError) return error.message || "Shopify data could not be loaded."
  return undefined
}

function moneySet(value: unknown) {
  const money = record(record(value).shopMoney)
  return {
    amount: numberValue(money.amount),
    currency: stringValue(money.currencyCode, "USD"),
  }
}

function formatMoney(amount: number, currency: string) {
  const safeCurrency = /^[A-Z]{3}$/.test(currency) ? currency : "USD"
  return new Intl.NumberFormat("en-US", { style: "currency", currency: safeCurrency }).format(amount)
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)
}

function formatPercent(value: number) {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)}%`
}

function orderMonthKey(value: unknown) {
  const date = new Date(stringValue(value))
  if (Number.isNaN(date.getTime())) return ""
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
}

function orderDateKey(value: unknown) {
  const date = new Date(stringValue(value))
  if (Number.isNaN(date.getTime())) return ""
  return date.toISOString().slice(0, 10)
}

function normalizeDateInput(value?: string) {
  const date = stringValue(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return ""
  const parsed = new Date(`${date}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime())) return ""
  return parsed.toISOString().slice(0, 10) === date ? date : ""
}

function dateKeyFromTime(value: number) {
  return new Date(value).toISOString().slice(0, 10)
}

function startOfUTCDate(value: number) {
  const date = new Date(value)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

function periodValue(value?: string) {
  const period = stringValue(value, SHOPIFY_DEFAULT_PERIOD_VALUE)
  return SHOPIFY_PERIOD_OPTIONS.some((option) => option.value === period && period !== SHOPIFY_CUSTOM_PERIOD_VALUE)
    ? period
    : SHOPIFY_DEFAULT_PERIOD_VALUE
}

function periodWindow(input: { refreshedAt: number; period?: string }) {
  const today = startOfUTCDate(input.refreshedAt)
  const date = new Date(today)
  const period = periodValue(input.period)
  if (period === SHOPIFY_ALL_PERIOD_VALUE) {
    return {
      startDate: dateKeyFromTime(today - SHOPIFY_DASHBOARD_RANGE_DAYS * 86_400_000),
      endDate: dateKeyFromTime(today),
      period,
    }
  }
  if (period === "today") {
    return { startDate: dateKeyFromTime(today), endDate: dateKeyFromTime(today), period }
  }
  if (period === "yesterday") {
    return { startDate: dateKeyFromTime(today - 86_400_000), endDate: dateKeyFromTime(today - 86_400_000), period }
  }
  if (period === "last_week") {
    const currentWeekStart = today - ((date.getUTCDay() + 6) % 7) * 86_400_000
    return {
      startDate: dateKeyFromTime(currentWeekStart - 7 * 86_400_000),
      endDate: dateKeyFromTime(currentWeekStart - 86_400_000),
      period,
    }
  }
  if (period === "last_month") {
    return {
      startDate: dateKeyFromTime(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1)),
      endDate: dateKeyFromTime(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 0)),
      period,
    }
  }
  if (period === "this_month") {
    return {
      startDate: dateKeyFromTime(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)),
      endDate: dateKeyFromTime(today),
      period,
    }
  }
  return {
    startDate: dateKeyFromTime(today - 6 * 86_400_000),
    endDate: dateKeyFromTime(today),
    period,
  }
}

function dateWindow(input: { refreshedAt: number; filters?: ShopifyDashboardFilters }) {
  const customStart = normalizeDateInput(input.filters?.startDate)
  const customEnd = normalizeDateInput(input.filters?.endDate)
  const fallbackDays = rangeDays(input.filters?.rangeDays)
  if (customStart || customEnd) {
    const endDate = customEnd || dateKeyFromTime(input.refreshedAt)
    const startDate = customStart || dateKeyFromTime(new Date(`${endDate}T00:00:00.000Z`).getTime() - fallbackDays * 86_400_000)
    return startDate <= endDate
      ? { startDate, endDate, custom: true as const }
      : { startDate: endDate, endDate: startDate, custom: true as const }
  }
  if (input.filters?.rangeDays === undefined) {
    return {
      ...periodWindow({ refreshedAt: input.refreshedAt, period: input.filters?.period }),
      custom: false as const,
    }
  }
  return {
    startDate: dateKeyFromTime(input.refreshedAt - fallbackDays * 86_400_000),
    endDate: dateKeyFromTime(input.refreshedAt),
    rangeDays: fallbackDays,
    custom: false as const,
  }
}

function formatDateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00.000Z`))
}

function trendBuckets(input: { startDate: string; endDate: string }) {
  const startTime = new Date(`${input.startDate}T00:00:00.000Z`).getTime()
  const endTime = new Date(`${input.endDate}T00:00:00.000Z`).getTime()
  const days = Math.max(0, Math.round((endTime - startTime) / 86_400_000))
  if (days <= 45) {
    return Array.from({ length: days + 1 }, (_, index) => {
      const date = new Date(startTime + index * 86_400_000)
      return {
        key: date.toISOString().slice(0, 10),
        label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date),
        granularity: "day" as const,
      }
    })
  }
  const start = new Date(`${input.startDate}T00:00:00.000Z`)
  start.setUTCDate(1)
  const end = new Date(`${input.endDate}T00:00:00.000Z`)
  end.setUTCDate(1)
  const monthCount = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth() + 1
  const withYear = monthCount > 12 || start.getUTCFullYear() !== end.getUTCFullYear()
  return Array.from({ length: Math.max(monthCount, 1) }, (_, index) => {
    const date = new Date(start)
    date.setUTCMonth(start.getUTCMonth() + index)
    return {
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en-US", withYear ? { month: "short", year: "numeric" } : { month: "short" }).format(date),
      granularity: "month" as const,
    }
  })
}

function orderLineItems(order: Record<string, unknown>) {
  return records(record(order.lineItems).nodes)
}

function orderDiscountCodes(order: Record<string, unknown>) {
  return stringList(order.discountCodes)
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

function rangeDays(value?: number) {
  return [7, 30, 90, 365, SHOPIFY_DASHBOARD_RANGE_DAYS].find((days) => days === value) ?? SHOPIFY_DASHBOARD_RANGE_DAYS
}

function legacyRangeLabel(value?: number) {
  const days = rangeDays(value)
  if (days === 7) return "Last 7 days"
  if (days === 30) return "Last 30 days"
  if (days === 90) return "Last 90 days"
  if (days === 365) return "Last 12 months"
  if (days === SHOPIFY_DASHBOARD_RANGE_DAYS) return "Last 24 months"
  return `Last ${days} days`
}

function rangeLabel(filters: ShopifyDashboardFilters | undefined, window: ReturnType<typeof dateWindow>) {
  if (window.custom) return `${formatDateLabel(window.startDate)} - ${formatDateLabel(window.endDate)}`
  if ("period" in window) return SHOPIFY_PERIOD_OPTIONS.find((option) => option.value === window.period)?.label ?? "All data"
  return legacyRangeLabel(filters?.rangeDays)
}

function filterValue(value?: string) {
  return stringValue(value, SHOPIFY_ALL_FILTER_VALUE).toLowerCase().replace(/[\s-]+/g, "_")
}

function fulfillmentFilterValue(value?: string) {
  const normalized = filterValue(value)
  if (normalized === "partially_fulfilled") return "partial"
  if (normalized === "restocked") return "fulfilled"
  return normalized
}

function fulfillmentStatus(order: Record<string, unknown>) {
  const status = stringValue(order.displayFulfillmentStatus)
  return status ? fulfillmentFilterValue(status) : "unknown"
}

function fulfillmentStatusLabel(value: string) {
  if (value === "unknown") return "Unknown"
  return SHOPIFY_FULFILLMENT_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? (value === "all" ? "All" : value.replaceAll("_", " "))
}

function orderSearchQuery(_input: { window: ReturnType<typeof dateWindow>; filters?: ShopifyDashboardFilters }) {
  return ""
}

function billingRegion(order: Record<string, unknown>) {
  const address = record(order.billingAddress)
  const country = stringValue(address.country)
  const province = stringValue(address.province) || stringValue(address.provinceCode)
  if (country && province) return `${country} / ${province}`
  return country || province || "Unknown"
}

function billingRegionOptions(orders: Record<string, unknown>[]) {
  return [...new Set(orders.map(billingRegion))].filter((region) => region !== "Unknown").sort((left, right) => left.localeCompare(right))
}

function dateWindowForOrders(window: ReturnType<typeof dateWindow>, orders: Record<string, unknown>[], refreshedAt: number) {
  if (!("period" in window) || window.period !== SHOPIFY_ALL_PERIOD_VALUE) return window
  const dates = orders.map((order) => orderDateKey(order.createdAt)).filter(Boolean).sort()
  const today = dateKeyFromTime(startOfUTCDate(refreshedAt))
  return {
    ...window,
    startDate: dates[0] ?? today,
    endDate: dates[dates.length - 1] ?? today,
  }
}

function matchesFilters(order: Record<string, unknown>, filters: ShopifyDashboardFilters | undefined, window: ReturnType<typeof dateWindow>) {
  const orderDate = orderDateKey(order.createdAt)
  if (!("period" in window) || window.period !== SHOPIFY_ALL_PERIOD_VALUE) {
    if (orderDate && (orderDate < window.startDate || orderDate > window.endDate)) return false
  }
  const selectedFulfillment = fulfillmentFilterValue(filters?.fulfillmentStatus)
  if (selectedFulfillment !== SHOPIFY_ALL_FILTER_VALUE && fulfillmentStatus(order) !== selectedFulfillment) return false
  const selectedRegion = stringValue(filters?.billingRegion, SHOPIFY_ALL_FILTER_VALUE)
  if (selectedRegion !== SHOPIFY_ALL_FILTER_VALUE && billingRegion(order) !== selectedRegion) return false
  return true
}

function share(value: number, max: number) {
  if (!max) return 0
  return Math.max(1, Math.round((value / max) * 100))
}

function aggregateItemSales(orders: Record<string, unknown>[], currency: string) {
  const items = [
    ...orders
      .flatMap(orderLineItems)
      .reduce((items, item) => {
        const title = stringValue(item.title, "Untitled item")
        const current = items.get(title) ?? { title, sales: 0, units: 0 }
        items.set(title, {
          title,
          sales: current.sales + moneySet(item.discountedTotalSet).amount,
          units: current.units + numberValue(item.quantity),
        })
        return items
      }, new Map<string, { title: string; sales: number; units: number }>())
      .values(),
  ]
    .sort((left, right) => right.sales - left.sales)
    .slice(0, 12)
  const max = items[0]?.sales ?? 0
  return items.map((item) => ({ title: item.title, sales: formatMoney(item.sales, currency), units: item.units, share: share(item.sales, max) }))
}

function aggregateDiscountCodes(orders: Record<string, unknown>[], currency: string) {
  const discounts = [
    ...orders
      .flatMap((order) => {
        const codes = orderDiscountCodes(order)
        const amount = moneySet(order.totalDiscountsSet).amount / Math.max(codes.length, 1)
        return codes.map((code) => ({ code, amount }))
      })
      .reduce((discounts, item) => {
        const current = discounts.get(item.code) ?? { code: item.code, orders: 0, amount: 0 }
        discounts.set(item.code, {
          code: item.code,
          orders: current.orders + 1,
          amount: current.amount + item.amount,
        })
        return discounts
      }, new Map<string, { code: string; orders: number; amount: number }>())
      .values(),
  ]
    .sort((left, right) => right.amount - left.amount)
    .slice(0, 12)
  const max = discounts[0]?.amount ?? 0
  return discounts.map((item) => ({ code: item.code, orders: item.orders, amount: formatMoney(item.amount, currency), share: share(item.amount, max) }))
}

function aggregateGeography(orders: Record<string, unknown>[], currency: string) {
  const regions = [
    ...orders
      .reduce((items, order) => {
        const region = billingRegion(order)
        const current = items.get(region) ?? { region, sales: 0, orders: 0 }
        items.set(region, {
          region,
          sales: current.sales + moneySet(order.totalPriceSet).amount,
          orders: current.orders + 1,
        })
        return items
      }, new Map<string, { region: string; sales: number; orders: number }>())
      .values(),
  ]
    .sort((left, right) => right.sales - left.sales)
    .slice(0, 8)
  const max = regions[0]?.sales ?? 0
  return regions.map((item) => ({
    region: item.region,
    sales: formatMoney(item.sales, currency),
    orders: item.orders,
    share: share(item.sales, max),
  }))
}

function aggregateFulfillment(orders: Record<string, unknown>[]) {
  const statuses = [
    ...orders
      .reduce((items, order) => {
        const status = fulfillmentStatus(order)
        const current = items.get(status) ?? { status, orders: 0 }
        items.set(status, {
          status,
          orders: current.orders + 1,
        })
        return items
      }, new Map<string, { status: string; orders: number }>())
      .values(),
  ]
    .sort((left, right) => right.orders - left.orders)
    .slice(0, 8)
  const max = statuses[0]?.orders ?? 0
  return statuses.map((item) => ({
    status: fulfillmentStatusLabel(item.status),
    orders: item.orders,
    share: share(item.orders, max),
  }))
}

function fulfilledOrderCount(orders: Record<string, unknown>[]) {
  return orders.filter((order) => SHOPIFY_COMPLETE_FULFILLMENT_STATUSES.has(fulfillmentStatus(order))).length
}

function discountedOrderCount(orders: Record<string, unknown>[]) {
  return orders.filter((order) => moneySet(order.totalDiscountsSet).amount > 0 || orderDiscountCodes(order).length > 0).length
}

function shippedOrderCount(orders: Record<string, unknown>[]) {
  return orders.filter((order) => moneySet(order.totalShippingPriceSet).amount > 0).length
}

function aggregateRevenueComposition(input: {
  grossSales: number
  discounts: number
  shipping: number
  taxes: number
  currency: string
}) {
  const rows = [
    { label: "Merchandise", amount: Math.max(input.grossSales - input.shipping - input.taxes, 0) },
    { label: "Discounts", amount: input.discounts },
    { label: "Shipping", amount: input.shipping },
    { label: "Tax", amount: input.taxes },
  ].filter((row) => row.amount > 0)
  const max = rows[0]?.amount ?? 0
  return rows.map((row) => ({
    label: row.label,
    value: formatMoney(row.amount, input.currency),
    share: share(row.amount, max),
  }))
}

function aggregateMerchantSignals(input: {
  orders: Record<string, unknown>[]
  grossSales: number
  discounts: number
  shipping: number
  units: number
}) {
  const discountRate = input.grossSales ? (input.discounts / input.grossSales) * 100 : 0
  const shippingShare = input.grossSales ? (input.shipping / input.grossSales) * 100 : 0
  const fulfilledShare = input.orders.length ? (fulfilledOrderCount(input.orders) / input.orders.length) * 100 : 0
  return [
    {
      label: "Units per order",
      value: input.orders.length ? formatCompactNumber(input.units / input.orders.length) : "--",
      note: "Basket depth",
      tone: "neutral" as const,
    },
    {
      label: "Discount rate",
      value: formatPercent(discountRate),
      note: "Checkout pressure",
      tone: discountRate > 25 ? ("warning" as const) : discountRate > 10 ? ("neutral" as const) : ("good" as const),
    },
    {
      label: "Shipping share",
      value: formatPercent(shippingShare),
      note: "Cart cost mix",
      tone: shippingShare > 20 ? ("warning" as const) : ("neutral" as const),
    },
    {
      label: "Fulfilled",
      value: formatPercent(fulfilledShare),
      note: "Order coverage",
      tone: fulfilledShare >= 90 ? ("good" as const) : fulfilledShare >= 60 ? ("neutral" as const) : ("warning" as const),
    },
  ]
}

function aggregateOrderHealth(input: {
  orders: Record<string, unknown>[]
  grossSales: number
  shipping: number
  units: number
  currency: string
}) {
  const fulfilled = fulfilledOrderCount(input.orders)
  const discounted = discountedOrderCount(input.orders)
  const shipped = shippedOrderCount(input.orders)
  const fulfilledShare = input.orders.length ? (fulfilled / input.orders.length) * 100 : 0
  const discountedShare = input.orders.length ? (discounted / input.orders.length) * 100 : 0
  const shippedShare = input.orders.length ? (shipped / input.orders.length) * 100 : 0
  return [
    {
      label: "Fulfillment coverage",
      value: formatPercent(fulfilledShare),
      note: `${fulfilled}/${input.orders.length} orders`,
      share: Math.round(fulfilledShare),
      tone: fulfilledShare >= 90 ? ("good" as const) : fulfilledShare >= 60 ? ("neutral" as const) : ("warning" as const),
    },
    {
      label: "Discounted orders",
      value: String(discounted),
      note: `${formatPercent(discountedShare)} of orders`,
      share: Math.round(discountedShare),
      tone: discountedShare > 55 ? ("warning" as const) : discountedShare > 25 ? ("neutral" as const) : ("good" as const),
    },
    {
      label: "Shipping collected",
      value: formatMoney(input.shipping, input.currency),
      note: `${formatPercent(shippedShare)} of orders`,
      share: Math.round(shippedShare),
      tone: "neutral" as const,
    },
    {
      label: "Units per order",
      value: input.orders.length ? formatCompactNumber(input.units / input.orders.length) : "--",
      note: `${input.units} units across ${input.orders.length} orders`,
      share: share(input.units / Math.max(input.orders.length, 1), 10),
      tone: "neutral" as const,
    },
  ]
}

function aggregateGrowthDrivers(input: {
  itemSales: ShopifyDashboardSnapshot["itemSales"]
  geography: ShopifyDashboardSnapshot["geography"]
  discountCodes: ShopifyDashboardSnapshot["discountCodes"]
  orderTrend: ShopifyDashboardSnapshot["orderTrend"]
}) {
  const peak = input.orderTrend.values.reduce(
    (best, value, index) => (value > best.value ? { value, index } : best),
    { value: 0, index: -1 },
  )
  return [
    input.itemSales[0] ? { label: "Top item", value: input.itemSales[0].title, note: input.itemSales[0].sales } : undefined,
    input.geography[0] ? { label: "Top region", value: input.geography[0].region, note: input.geography[0].sales } : undefined,
    peak.index >= 0 ? { label: "Peak period", value: input.orderTrend.labels[peak.index] ?? "Unknown", note: `${peak.value} orders` } : undefined,
    input.discountCodes[0]
      ? { label: "Top discount code", value: input.discountCodes[0].code, note: input.discountCodes[0].amount }
      : { label: "Promo posture", value: "No code usage", note: "Revenue is not code-led" },
  ].filter((item): item is { label: string; value: string; note: string } => item !== undefined)
}

function aggregateAttentionItems(input: {
  orders: Record<string, unknown>[]
  grossSales: number
  discounts: number
  shipping: number
  filters?: ShopifyDashboardFilters
}) {
  if (input.orders.length === 0) {
    return [
      {
        title: "No matching orders",
        detail: "Widen the period or clear one of the active filters.",
        tone: "warning" as const,
      },
    ]
  }
  const discountRate = input.grossSales ? (input.discounts / input.grossSales) * 100 : 0
  const shippingShare = input.grossSales ? (input.shipping / input.grossSales) * 100 : 0
  const fulfilledShare = (fulfilledOrderCount(input.orders) / input.orders.length) * 100
  const warnings = [
    fulfilledShare < 60
      ? {
          title: "Fulfillment needs attention",
          detail: "No orders in this view are marked fulfilled.",
          tone: "warning" as const,
        }
      : undefined,
    discountRate > 25
      ? {
          title: "Discount pressure is high",
          detail: `${formatPercent(discountRate)} of gross sales is discounted in this view.`,
          tone: "warning" as const,
        }
      : undefined,
    shippingShare > 20
      ? {
          title: "Shipping is a large cost component",
          detail: `${formatPercent(shippingShare)} of gross sales is shipping charges.`,
          tone: "warning" as const,
        }
      : undefined,
  ].filter((item): item is { title: string; detail: string; tone: "warning" } => item !== undefined)
  if (warnings.length > 0) return warnings
  if (input.discounts === 0) {
    return [
      {
        title: "No discount pressure",
        detail: "Sales are holding without code usage.",
        tone: "good" as const,
      },
    ]
  }
  return [
    {
      title: "View is balanced",
      detail: "Sales, shipping, discounts, and fulfillment are within normal operating bands.",
      tone: "good" as const,
    },
  ]
}

function dashboardPageOrders(page: Record<string, unknown>) {
  return records(record(record(page).orders).nodes)
}

function dashboardPageInfo(page: Record<string, unknown>) {
  return record(record(record(page).orders).pageInfo)
}

async function shopifyDashboardPages(input: {
  connection: ShopifyConnectionRecord
  queryString: string
  cursor?: string | null
  fetchImpl?: typeof fetch
  pages?: Record<string, unknown>[]
}): Promise<{ pages: Record<string, unknown>[]; complete: boolean }> {
  const data = await shopifyGraphql({
    shopDomain: input.connection.shopDomain,
    apiVersion: input.connection.apiVersion,
    accessToken: input.connection.accessToken,
    query: dashboardQuery,
    variables: { query: input.queryString, cursor: input.cursor ?? null },
    fetchImpl: input.fetchImpl,
  })
  const pages = [...(input.pages ?? []), data]
  const pageInfo = dashboardPageInfo(data)
  const cursor = stringValue(pageInfo.endCursor)
  if (Boolean(pageInfo.hasNextPage) && cursor && pages.length < SHOPIFY_MAX_ORDER_PAGES) {
    return shopifyDashboardPages({
      connection: input.connection,
      queryString: input.queryString,
      cursor,
      fetchImpl: input.fetchImpl,
      pages,
    })
  }
  return {
    pages,
    complete: !Boolean(pageInfo.hasNextPage) || !cursor,
  }
}

function mergeDashboardPages(pages: Record<string, unknown>[]) {
  const first = pages[0] ?? {}
  return {
    shop: record(first.shop),
    orders: {
      nodes: pages.flatMap(dashboardPageOrders),
    },
  }
}

function connectedSnapshot(input: {
  connection: ShopifyConnectionRecord
  data: Record<string, unknown>
  filters?: ShopifyDashboardFilters
  window: ReturnType<typeof dateWindow>
  syncStatus: {
    apiPages: number
    complete: boolean
  }
  viewConfig: ShopifyDashboardViewConfig
  refreshedAt: number
}): ShopifyDashboardSnapshot {
  const allOrders = records(record(input.data.orders).nodes)
  const window = dateWindowForOrders(input.window, allOrders, input.refreshedAt)
  const orders = allOrders.filter((order) => matchesFilters(order, input.filters, window))
  const shop = record(input.data.shop)
  const currency =
    orders.map((order) => moneySet(order.totalPriceSet).currency).find(Boolean) || stringValue(shop.currencyCode, "USD")
  const grossSales = sum(orders.map((order) => moneySet(order.totalPriceSet).amount))
  const discounts = sum(orders.map((order) => moneySet(order.totalDiscountsSet).amount))
  const shipping = sum(orders.map((order) => moneySet(order.totalShippingPriceSet).amount))
  const taxes = sum(orders.map((order) => moneySet(order.totalTaxSet).amount))
  const units = sum(orders.flatMap(orderLineItems).map((item) => numberValue(item.quantity)))
  const buckets = trendBuckets(window)
  const orderCounts = orders.reduce<Record<string, number>>(
    (counts, order) => ({
      ...counts,
      [buckets[0]?.granularity === "day" ? orderDateKey(order.createdAt) : orderMonthKey(order.createdAt)]:
        (counts[buckets[0]?.granularity === "day" ? orderDateKey(order.createdAt) : orderMonthKey(order.createdAt)] ?? 0) + 1,
    }),
    {},
  )
  const orderTrend = {
    labels: buckets.map((bucket) => bucket.label),
    values: buckets.map((bucket) => orderCounts[bucket.key] ?? 0),
  }
  const itemSales = aggregateItemSales(orders, currency)
  const discountCodes = aggregateDiscountCodes(orders, currency)
  const fulfillmentBreakdown = aggregateFulfillment(orders)
  const geography = aggregateGeography(orders, currency)
  const storefrontUrl = normalizeStorefrontUrl(
    stringValue(record(shop.primaryDomain).url) || stringValue(shop.url) || `https://${input.connection.shopDomain}`,
  )
  return {
    connected: true,
    shopDomain: input.connection.shopDomain,
    shopName: stringValue(shop.name, input.connection.shopName),
    ...(storefrontUrl ? { storefrontUrl, storefrontIconUrl: `${storefrontUrl}/favicon.ico` } : {}),
    tokenLast4: input.connection.tokenLast4,
    refreshedAt: input.refreshedAt,
    metrics: [
      { key: "gross-sales", label: "Gross Sales", value: formatMoney(grossSales, currency), note: "Live Shopify data" },
      { key: "orders", label: "Orders", value: String(orders.length), note: rangeLabel(input.filters, window) },
      {
        key: "aov",
        label: "AOV",
        value: orders.length ? formatMoney(grossSales / orders.length, currency) : "--",
        note: "Average order value",
      },
      { key: "units", label: "Units Sold", value: String(units), note: "Line item quantity" },
      { key: "discounts", label: "Discounts", value: formatMoney(discounts, currency), note: "Applied at checkout" },
    ],
    orderTrend,
    itemSales,
    discountCodes,
    fulfillmentBreakdown,
    geography,
    filterOptions: {
      billingRegions: billingRegionOptions(allOrders),
    },
    viewConfig: input.viewConfig,
    revenueComposition: aggregateRevenueComposition({ grossSales, discounts, shipping, taxes, currency }),
    merchantSignals: aggregateMerchantSignals({ orders, grossSales, discounts, shipping, units }),
    orderHealth: aggregateOrderHealth({ orders, grossSales, shipping, units, currency }),
    growthDrivers: aggregateGrowthDrivers({ itemSales, geography, discountCodes, orderTrend }),
    syncStatus: {
      apiPages: input.syncStatus.apiPages,
      complete: input.syncStatus.complete,
      ordersLoaded: allOrders.length,
      ordersMatched: orders.length,
    },
    attentionItems: aggregateAttentionItems({ orders, grossSales, discounts, shipping, filters: input.filters }),
    salesBreakdown: [
      { label: "Gross Sales", value: formatMoney(grossSales, currency) },
      { label: "Discounts", value: formatMoney(discounts, currency) },
      { label: "Shipping charges", value: formatMoney(shipping, currency) },
      { label: "Sales taxes", value: formatMoney(taxes, currency) },
    ],
  }
}

export function buildShopifyDashboardSnapshotFromData(input: ShopifyCachedDashboardInput) {
  const refreshedAt = input?.now ?? Date.now()
  const viewConfig: ShopifyDashboardViewConfig = {
    layoutLocked: false,
    sections: input?.sections?.length ? input.sections : SHOPIFY_DEFAULT_SECTION_ORDER,
  }
  const connection: ShopifyConnectionRecord = {
    connected: true,
    shopDomain: input.connection.shopDomain,
    apiVersion: normalizeApiVersion(input.connection.apiVersion),
    shopName: input.connection.shopName ?? input.connection.shopDomain,
    tokenLast4: input.connection.tokenLast4 ?? input.connection.accessToken?.slice(-4) ?? "",
    connectedAt: refreshedAt,
    accessToken: input.connection.accessToken ?? "",
  }
  const window = dateWindow({ refreshedAt, filters: input?.filters })
  const filters: ShopifyDashboardFilters = {
    ...input?.filters,
    ...(window.custom
      ? { startDate: window.startDate, endDate: window.endDate, period: undefined, rangeDays: undefined }
      : "period" in window
        ? { period: window.period, rangeDays: undefined }
        : { rangeDays: window.rangeDays, period: undefined }),
  }
  return connectedSnapshot({
    connection,
    filters,
    window,
    syncStatus: {
      apiPages: input.syncStatus?.apiPages ?? 0,
      complete: input.syncStatus?.complete ?? true,
    },
    viewConfig,
    refreshedAt,
    data: input.data,
  })
}

export async function loadShopifyDashboardSnapshot(input?: ShopifyDashboardInput) {
  const refreshedAt = input?.now ?? Date.now()
  const viewConfig: ShopifyDashboardViewConfig = {
    layoutLocked: false,
    sections: input?.sections?.length ? input.sections : SHOPIFY_DEFAULT_SECTION_ORDER,
  }
  const connection: ShopifyConnectionRecord | null = input?.connection
    ? {
        connected: true,
        shopDomain: input.connection.shopDomain,
        apiVersion: normalizeApiVersion(input.connection.apiVersion),
        shopName: input.connection.shopName ?? input.connection.shopDomain,
        tokenLast4: input.connection.tokenLast4 ?? input.connection.accessToken.slice(-4),
        connectedAt: refreshedAt,
        accessToken: input.connection.accessToken,
      }
    : null
  if (!connection) return disconnectedShopifySnapshot(refreshedAt, viewConfig)
  const window = dateWindow({ refreshedAt, filters: input?.filters })
  const filters: ShopifyDashboardFilters = {
    ...input?.filters,
    ...(window.custom
      ? { startDate: window.startDate, endDate: window.endDate, period: undefined, rangeDays: undefined }
      : "period" in window
        ? { period: window.period, rangeDays: undefined }
        : { rangeDays: window.rangeDays, period: undefined }),
  }
  const queryString = orderSearchQuery({ window, filters })
  const dashboardPages = await shopifyDashboardPages({
    connection,
    queryString,
    fetchImpl: input?.fetchImpl,
  }).catch((error) => {
    const issue = shopifyDashboardLoadIssue(error)
    if (issue) return { issue }
    throw error
  })
  if ("issue" in dashboardPages) return disconnectedShopifySnapshot(refreshedAt, viewConfig, { connection, issue: dashboardPages.issue })
  return buildShopifyDashboardSnapshotFromData({
    connection,
    filters,
    syncStatus: {
      apiPages: dashboardPages.pages.length,
      complete: dashboardPages.complete,
    },
    now: refreshedAt,
    sections: input?.sections,
    data: mergeDashboardPages(dashboardPages.pages),
  })
}
