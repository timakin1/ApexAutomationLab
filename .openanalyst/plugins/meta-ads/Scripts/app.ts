// Meta Ads — cohesive app module. Calls the real Meta Marketing (Graph) API with
// the user's stored credentials. The engine injects the per-account connection
// access token as `inputs.__credentials` for this plugin's script tools
// (it declares auth/login.md); the model never supplies the token.
// Read-only insights. The plugin ALSO manages its own MULTI-ACCOUNT token store
// (output/meta-ads/state/meta.json): the user can add several Marketing-API access tokens, each
// resolving to its ad accounts, and switch the active account. Read tools use
// the active stored token, falling back to the engine-injected __credentials.

import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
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

const GRAPH = "https://graph.facebook.com/v25.0"
const GRAPH_CACHE_TTL_MS = 90_000
const GRAPH_RATE_LIMIT_COOLDOWN_MS = 120_000
const GRAPH_MAX_PAGES = 50

type MetaCreds = { adAccountId?: string; accessToken: string }
type GraphCacheEntry = { expires: number; value: Promise<Record<string, unknown>> }
type RateLimitEntry = { expires: number; message: string }

const graphCache = new Map<string, GraphCacheEntry>()
const graphRateLimits = new Map<string, RateLimitEntry>()

function cleanToken(value: unknown): string {
  const token = String(value ?? "").replace(/[\s\u200B-\u200D\uFEFF]/g, "")
  return token.toLowerCase().startsWith("bearer") ? token.slice(6) : token
}

function accountId(value: unknown): string {
  const id = String(value ?? "").trim()
  if (!id) return ""
  return id.startsWith("act_") ? id : "act_" + id.replace(/[^0-9]/g, "")
}

function metaCreds(i: { __credentials?: Record<string, string> }): MetaCreds | undefined {
  const c = i?.__credentials ?? {}
  const adAccountId = accountId(c.adAccountId)
  const accessToken = cleanToken(c.accessToken)
  if (!accessToken) return undefined
  return adAccountId && adAccountId !== "act_" ? { adAccountId, accessToken } : { accessToken }
}

function graphCacheKey(creds: MetaCreds, edge: string, params: Record<string, string>) {
  return JSON.stringify([
    creds.accessToken,
    edge,
    Object.entries(params).sort(([a], [b]) => a.localeCompare(b)),
  ])
}

function graphRateLimitScope(creds: MetaCreds, edge: string) {
  if (!edge.includes("/insights")) return ""
  const scope = edge.split("/")[0] || edge
  return `${creds.accessToken}:${scope}:insights`
}

function isRateLimitMessage(message: string) {
  return /too many calls|rate.?limit|request limit|call count|temporarily blocked/i.test(message)
}

function graphErrorMessage(status: number, body: Record<string, unknown>) {
  const error = record(body.error)
  const message = String(error.message ?? "").trim()
  if (isRateLimitMessage(message)) {
    return "Meta temporarily rate-limited insight reads for this ad account. Wait a few minutes before refreshing; the dashboard will keep account metadata available."
  }
  return `Meta API ${status}: ${message || "Request failed."}`
}

async function fetchGraph(creds: MetaCreds, edge: string, params: Record<string, string> = {}): Promise<Record<string, unknown>> {
  const url = new URL(`${GRAPH}/${edge}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set("access_token", creds.accessToken)
  const res = await fetch(url)
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const message = graphErrorMessage(res.status, body)
    const scope = graphRateLimitScope(creds, edge)
    if (scope && isRateLimitMessage(message)) graphRateLimits.set(scope, { expires: Date.now() + GRAPH_RATE_LIMIT_COOLDOWN_MS, message })
    throw new Error(message)
  }
  return body
}

async function graph(creds: MetaCreds, edge: string, params: Record<string, string> = {}): Promise<Record<string, unknown>> {
  const limited = graphRateLimits.get(graphRateLimitScope(creds, edge))
  if (limited && limited.expires > Date.now()) throw new Error(limited.message)
  const key = graphCacheKey(creds, edge, params)
  const cached = graphCache.get(key)
  if (cached && cached.expires > Date.now()) return cached.value
  const value = fetchGraph(creds, edge, params)
  graphCache.set(key, { expires: Date.now() + GRAPH_CACHE_TTL_MS, value })
  return value.catch((e) => {
    graphCache.delete(key)
    throw e
  })
}

// Write counterpart: POST (create/update) or DELETE against a Graph edge. Object
// params are JSON-encoded (Meta expects JSON strings for arrays/objects). Empty
// values are dropped so partial updates only touch the fields provided.
async function graphWrite(
  creds: MetaCreds,
  edge: string,
  params: Record<string, unknown> = {},
  method: "POST" | "DELETE" = "POST",
): Promise<Record<string, unknown>> {
  const url = new URL(`${GRAPH}/${edge}`)
  const form = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue
    form.set(k, typeof v === "string" || typeof v === "number" ? String(v) : JSON.stringify(v))
  }
  form.set("access_token", creds.accessToken)
  let res: Response
  if (method === "DELETE") {
    for (const [k, v] of form.entries()) url.searchParams.set(k, v)
    res = await fetch(url, { method: "DELETE" })
  } else {
    res = await fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: form })
  }
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const err = (body.error as { message?: string } | undefined)?.message
    throw new Error(`Meta API ${res.status}: ${err ?? res.statusText}`)
  }
  return body
}

// Budget helper: tools accept budgets in account-currency UNITS (e.g. 50 = 50.00/day);
// Meta's API wants minor units (cents), so multiply by 100.
function toMinorUnits(value: unknown): number | undefined {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined
}

async function resolveAccountId(creds: MetaCreds): Promise<string> {
  if (creds.adAccountId) return creds.adAccountId
  const resp = await graph(creds, "me/adaccounts", { fields: "id", limit: "1" })
  const first = Array.isArray(resp.data) ? resp.data.find((row) => row && typeof row === "object") : undefined
  const id = accountId((first as Record<string, unknown> | undefined)?.id)
  if (!id || id === "act_") throw new Error("Meta API did not return an ad account for this token.")
  return id
}

async function scopedAccountId(creds: MetaCreds, value: unknown): Promise<string> {
  const selected = accountId(value)
  return selected && selected !== "act_" ? selected : resolveAccountId(creds)
}

async function scopedAccountDetails(creds: MetaCreds, value: unknown): Promise<{ id: string; name: string; currency: string }> {
  const id = await scopedAccountId(creds, value)
  const s = await loadStore()
  const stored = s.connections.flatMap((c) => c.accounts).find((a) => a.id === id)
  if (stored) return { id, name: stored.name || id, currency: stored.currency || "USD" }
  const acct = await graph(creds, id, { fields: "name,currency,account_status" })
  return { id, name: String(acct.name ?? id), currency: String(acct.currency ?? "USD") }
}

function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
function round2(n: number): number {
  return Math.round(n * 100) / 100
}
function isoDate(value: unknown): string {
  const text = String(value ?? "").trim()
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : ""
}
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
function text(value: unknown): string {
  return typeof value === "string" ? value : ""
}
function firstText(...values: unknown[]): string {
  return values.map(text).find(Boolean) ?? ""
}
function thumbnailSourceUrl(value: unknown): string {
  const query = text(value).split("?")[1] ?? ""
  if (!query) return ""
  const params = new URLSearchParams(query)
  return ["url", "src", "source"].map((key) => params.get(key) ?? "").find((url) => /^https?:\/\//i.test(url)) ?? ""
}
function firstRecord(value: unknown): Record<string, unknown> {
  return record(Array.isArray(value) ? value.find((item) => Object.keys(record(item)).length) : undefined)
}
function creativeImageHash(creative: Record<string, unknown>): string {
  const story = record(creative.object_story_spec)
  const link = record(story.link_data)
  const photo = record(story.photo_data)
  const attachment = firstRecord(link.child_attachments)
  return firstText(creative.image_hash, link.image_hash, attachment.image_hash, photo.image_hash)
}
function creativeVideoId(creative: Record<string, unknown>): string {
  const story = record(creative.object_story_spec)
  const link = record(story.link_data)
  const video = record(story.video_data)
  const attachment = firstRecord(link.child_attachments)
  const asset = record(creative.asset_feed_spec)
  const assetVideo = firstRecord(asset.videos)
  return firstText(creative.video_id, video.video_id, link.video_id, attachment.video_id, assetVideo.video_id)
}
function creativeImageUrl(creative: Record<string, unknown>): string {
  const story = record(creative.object_story_spec)
  const link = record(story.link_data)
  const photo = record(story.photo_data)
  const video = record(story.video_data)
  const attachment = firstRecord(link.child_attachments)
  const asset = record(creative.asset_feed_spec)
  const assetImage = firstRecord(asset.images)
  const assetVideo = firstRecord(asset.videos)
  return firstText(
    creative.image_url,
    link.picture,
    link.image_url,
    attachment.picture,
    attachment.image_url,
    photo.url,
    video.image_url,
    video.thumbnail_url,
    assetImage.url,
    assetImage.image_url,
    assetVideo.thumbnail_url,
    thumbnailSourceUrl(creative.thumbnail_url),
    creative.thumbnail_url,
  )
}
async function adImageMetaByHash(creds: MetaCreds, adAccountId: string, hashes: string[]): Promise<Record<string, Record<string, unknown>>> {
  if (!hashes.length) return {}
  const resp = await graph(creds, `${adAccountId}/adimages`, { fields: "hash,name,url,permalink_url", hashes: JSON.stringify(hashes), limit: String(hashes.length) }).catch(() => ({ data: [] }))
  return Object.fromEntries((Array.isArray(resp.data) ? resp.data : []).map((row) => {
    const item = record(row)
    return [String(item.hash ?? ""), item]
  }).filter(([hash]) => hash))
}
async function videoMetaById(creds: MetaCreds, ids: string[]): Promise<Record<string, Record<string, unknown>>> {
  if (!ids.length) return {}
  return Object.fromEntries(await Promise.all(ids.map((id) =>
    graph(creds, id, { fields: "source,picture,permalink_url" })
      .then((video) => [id, video] as const)
      .catch(() => [id, {}] as const),
  )))
}

function timeRange(rangeDays: unknown, since?: unknown, until?: unknown): string {
  const customSince = isoDate(since)
  const customUntil = isoDate(until)
  if (customSince && customUntil) return JSON.stringify({ since: customSince <= customUntil ? customSince : customUntil, until: customSince <= customUntil ? customUntil : customSince })
  const days = num(rangeDays) > 0 ? num(rangeDays) : 30
  const currentUntil = new Date()
  const currentSince = new Date(currentUntil.getTime() - days * 86400000)
  const fmt = (d: Date) => d.toISOString().slice(0, 10)
  return JSON.stringify({ since: fmt(currentSince), until: fmt(currentUntil) })
}
function roasOf(ins: Record<string, unknown>): number {
  const r = ins.purchase_roas
  if (Array.isArray(r) && r[0] && typeof r[0] === "object") return round2(num((r[0] as Record<string, unknown>).value))
  return 0
}
function conversionsOf(ins: Record<string, unknown>): number {
  const a = ins.actions
  if (!Array.isArray(a)) return 0
  const purchase = a.find((x) => /purchase/i.test(String((x as Record<string, unknown>).action_type)))
  if (purchase) return num((purchase as Record<string, unknown>).value)
  return a.reduce((s, x) => {
    const t = String((x as Record<string, unknown>).action_type)
    return /conversion|purchase|lead|complete_registration/i.test(t) ? s + num((x as Record<string, unknown>).value) : s
  }, 0)
}
function firstInsight(resp: Record<string, unknown>): Record<string, unknown> {
  const data = resp.data
  return Array.isArray(data) && data[0] && typeof data[0] === "object" ? (data[0] as Record<string, unknown>) : {}
}
function graphRows(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(record).filter((row) => Object.keys(row).length > 0) : []
}
async function graphAll(creds: MetaCreds, edge: string, params: Record<string, string> = {}, after = "", pages = 0): Promise<Record<string, unknown>[]> {
  const payload = await graph(creds, edge, { limit: "500", ...params, ...(after ? { after } : {}) })
  const rows = graphRows(payload.data)
  const paging = record(payload.paging)
  const cursor = text(record(paging.cursors).after)
  if (text(paging.next) && cursor && pages + 1 < GRAPH_MAX_PAGES) {
    return rows.concat(await graphAll(creds, edge, params, cursor, pages + 1))
  }
  return rows
}

const NOT_CONNECTED = {
  ok: false as const,
  error: "not_connected",
  actionRequired:
    "Connect Meta Ads in the Account tab with a Marketing API access token that has ads_read / read_insights.",
}

export async function summary(i: { __credentials?: Record<string, string>; rangeDays?: number | string; accountID?: string; since?: string; until?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  try {
    const tr = timeRange(i?.rangeDays, i?.since, i?.until)
    const account = await scopedAccountDetails(creds, i?.accountID)
    const insResp = await graph(creds, `${account.id}/insights`, {
      fields: "spend,impressions,clicks,ctr,cpc,actions,purchase_roas",
      time_range: tr,
    })
    const ins = firstInsight(insResp)
    const spend = round2(num(ins.spend))
    const conversions = conversionsOf(ins)
    const result = {
      ok: true,
      accountName: account.name,
      currency: account.currency,
      spend,
      impressions: num(ins.impressions),
      clicks: num(ins.clicks),
      ctr: round2(num(ins.ctr)),
      cpc: round2(num(ins.cpc)),
      conversions,
      roas: roasOf(ins),
      costPerConversion: conversions ? round2(spend / conversions) : 0,
    }
    await saveFetchedCache("summary", account.id, { timeRange: tr }, result).catch(() => undefined)
    return result
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function listCampaigns(i: { __credentials?: Record<string, string>; rangeDays?: number | string; status?: string; accountID?: string; since?: string; until?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, campaigns: [] }
  try {
    const tr = timeRange(i?.rangeDays, i?.since, i?.until)
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const campRows = await graphAll(creds, `${adAccountId}/campaigns`, { fields: "id,name,status,objective,updated_time" })
    const insightRows = await graphAll(creds, `${adAccountId}/insights`, {
      level: "campaign",
      fields: "campaign_id,spend,impressions,clicks,ctr,purchase_roas",
      time_range: tr,
    })
    const byId: Record<string, Record<string, unknown>> = {}
    for (const row of insightRows) byId[String(row.campaign_id)] = row
    const want = String(i?.status ?? "").toUpperCase()
    const campaigns = campRows
      .filter((c) => !want || String(c.status).toUpperCase() === want)
      .map((c) => {
        const ins = byId[String(c.id)] ?? {}
        return {
          id: String(c.id),
          name: String(c.name ?? "Untitled"),
          status: String(c.status ?? ""),
          objective: String(c.objective ?? ""),
          spend: round2(num(ins.spend)),
          impressions: num(ins.impressions),
          clicks: num(ins.clicks),
          ctr: round2(num(ins.ctr)),
          roas: roasOf(ins),
          updatedAt: String(c.updated_time ?? ""),
        }
      })
    const result = { ok: true, campaigns }
    await saveFetchedCache("campaigns", adAccountId, { timeRange: tr, status: want }, result).catch(() => undefined)
    return result
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), campaigns: [] }
  }
}

export async function getCampaign(i: { __credentials?: Record<string, string>; id?: string; rangeDays?: number | string }) {
  const creds = await resolveCreds(i)
  const id = String(i?.id ?? "").trim()
  if (!creds) return NOT_CONNECTED
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Open a campaign from the Campaigns list." }
  try {
    const tr = timeRange(i?.rangeDays)
    const camp = await graph(creds, id, { fields: "id,name,status,objective,daily_budget,updated_time" })
    const insResp = await graph(creds, `${id}/insights`, {
      fields: "spend,impressions,clicks,ctr,cpc,actions,purchase_roas",
      time_range: tr,
    })
    const ins = firstInsight(insResp)
    const conversions = conversionsOf(ins)
    const result = {
      ok: true,
      campaign: {
        id: String(camp.id ?? id),
        name: String(camp.name ?? ""),
        status: String(camp.status ?? ""),
        objective: String(camp.objective ?? ""),
        dailyBudget: num(camp.daily_budget),
        spend: round2(num(ins.spend)),
        impressions: num(ins.impressions),
        clicks: num(ins.clicks),
        ctr: round2(num(ins.ctr)),
        cpc: round2(num(ins.cpc)),
        conversions,
        roas: roasOf(ins),
        updatedAt: String(camp.updated_time ?? ""),
      },
    }
    await saveFetchedCache("campaign", creds.adAccountId ?? "me", { id, timeRange: tr }, result).catch(() => undefined)
    return result
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  Campaign lifecycle (write) — create / update / status / duplicate / delete
//  These hit the Graph API directly with the active stored token. The UI buttons
//  and the chat AI call the SAME tools, so anything a user can do in the UI the
//  AI can do too.
// ════════════════════════════════════════════════════════════════════════════

const CAMPAIGN_OBJECTIVES = [
  "OUTCOME_SALES", "OUTCOME_LEADS", "OUTCOME_ENGAGEMENT", "OUTCOME_AWARENESS", "OUTCOME_TRAFFIC", "OUTCOME_APP_PROMOTION",
]
function normalizeObjective(value: unknown): string {
  const v = String(value ?? "").toUpperCase().trim()
  if (CAMPAIGN_OBJECTIVES.includes(v)) return v
  // Friendly aliases → outcome objectives (ODAX).
  const alias: Record<string, string> = {
    SALES: "OUTCOME_SALES", CONVERSIONS: "OUTCOME_SALES", PURCHASE: "OUTCOME_SALES",
    LEADS: "OUTCOME_LEADS", LEAD_GENERATION: "OUTCOME_LEADS",
    ENGAGEMENT: "OUTCOME_ENGAGEMENT", AWARENESS: "OUTCOME_AWARENESS", REACH: "OUTCOME_AWARENESS",
    TRAFFIC: "OUTCOME_TRAFFIC", LINK_CLICKS: "OUTCOME_TRAFFIC", APP: "OUTCOME_APP_PROMOTION", APP_PROMOTION: "OUTCOME_APP_PROMOTION",
  }
  return alias[v] ?? "OUTCOME_TRAFFIC"
}

// Create a campaign. Budget is optional here (often set at the ad-set level).
export async function createCampaign(i: {
  __credentials?: Record<string, string>; accountID?: string
  name?: string; objective?: string; status?: string
  dailyBudget?: number | string; lifetimeBudget?: number | string
  bidStrategy?: string; specialAdCategories?: string[]
}) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const name = String(i?.name ?? "").trim()
  if (!name) return { ok: false, error: "missing_name", actionRequired: "Provide a campaign name." }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const params: Record<string, unknown> = {
      name,
      objective: normalizeObjective(i?.objective ?? "OUTCOME_TRAFFIC"),
      status: String(i?.status ?? "PAUSED").toUpperCase(),
      special_ad_categories: Array.isArray(i?.specialAdCategories) ? i!.specialAdCategories : [],
    }
    const daily = toMinorUnits(i?.dailyBudget)
    const life = toMinorUnits(i?.lifetimeBudget)
    if (daily) params.daily_budget = daily
    else if (life) params.lifetime_budget = life
    if (i?.bidStrategy) params.bid_strategy = String(i.bidStrategy).toUpperCase()
    const resp = await graphWrite(creds, `${adAccountId}/campaigns`, params)
    return { ok: true, id: String(resp.id ?? ""), name, objective: params.objective, status: params.status }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// Update a campaign — only the fields provided are changed.
export async function updateCampaign(i: {
  __credentials?: Record<string, string>; id?: string
  name?: string; status?: string; objective?: string
  dailyBudget?: number | string; lifetimeBudget?: number | string; bidStrategy?: string
}) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the campaign id." }
  const params: Record<string, unknown> = {}
  if (i?.name) params.name = String(i.name)
  if (i?.status) params.status = String(i.status).toUpperCase()
  if (i?.objective) params.objective = normalizeObjective(i.objective)
  const daily = toMinorUnits(i?.dailyBudget)
  const life = toMinorUnits(i?.lifetimeBudget)
  if (daily) params.daily_budget = daily
  if (life) params.lifetime_budget = life
  if (i?.bidStrategy) params.bid_strategy = String(i.bidStrategy).toUpperCase()
  if (!Object.keys(params).length) return { ok: false, error: "no_changes", actionRequired: "Pass at least one field to update (name, status, objective, dailyBudget…)." }
  try {
    await graphWrite(creds, id, params)
    return { ok: true, id, updated: Object.keys(params) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// Pause or resume a campaign (convenience over updateCampaign).
export async function setCampaignStatus(i: { __credentials?: Record<string, string>; id?: string; status?: string; paused?: boolean }) {
  const status = i?.status ? String(i.status).toUpperCase() : i?.paused ? "PAUSED" : "ACTIVE"
  return updateCampaign({ __credentials: i?.__credentials, id: i?.id, status })
}

// Duplicate a campaign (deep copy = ad sets + ads). New copy starts PAUSED by default.
export async function duplicateCampaign(i: { __credentials?: Record<string, string>; id?: string; deepCopy?: boolean; statusOption?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the campaign id to duplicate." }
  try {
    const params: Record<string, unknown> = {
      deep_copy: i?.deepCopy !== false,
      status_option: String(i?.statusOption ?? "PAUSED").toUpperCase(),
    }
    const resp = await graphWrite(creds, `${id}/copies`, params)
    const copied = resp.copied_object_id ?? resp.id ?? (resp.ad_object_ids as Record<string, unknown> | undefined)?.copied_object_id
    return { ok: true, copiedId: String(copied ?? ""), source: id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// Delete a campaign (irreversible on Meta — removes its ad sets and ads too).
export async function deleteCampaign(i: { __credentials?: Record<string, string>; id?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the campaign id to delete." }
  try {
    await graphWrite(creds, id, {}, "DELETE")
    return { ok: true, deleted: id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  Ad-set lifecycle (write) — create / update / status / duplicate / delete
// ════════════════════════════════════════════════════════════════════════════

// Create an ad set under a campaign. Minimal viable targeting (countries + age)
// so it actually creates; advanced targeting is added later. Defaults to
// LINK_CLICKS / IMPRESSIONS which need no pixel.
export async function createAdSet(i: {
  __credentials?: Record<string, string>; accountID?: string; campaignId?: string; name?: string
  dailyBudget?: number | string; lifetimeBudget?: number | string; bidAmount?: number | string
  optimizationGoal?: string; billingEvent?: string; countries?: string[]; ageMin?: number; ageMax?: number; status?: string
}) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const campaignId = String(i?.campaignId ?? "").trim()
  const name = String(i?.name ?? "").trim()
  if (!campaignId) return { ok: false, error: "missing_campaign", actionRequired: "Provide the campaignId this ad set belongs to." }
  if (!name) return { ok: false, error: "missing_name", actionRequired: "Provide an ad set name." }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const countries = (Array.isArray(i?.countries) && i!.countries.length ? i!.countries : ["US"]).map((c) => String(c).toUpperCase())
    const targeting = { geo_locations: { countries }, age_min: num(i?.ageMin) || 18, age_max: num(i?.ageMax) || 65 }
    const params: Record<string, unknown> = {
      name,
      campaign_id: campaignId,
      optimization_goal: String(i?.optimizationGoal ?? "LINK_CLICKS").toUpperCase(),
      billing_event: String(i?.billingEvent ?? "IMPRESSIONS").toUpperCase(),
      targeting,
      status: String(i?.status ?? "PAUSED").toUpperCase(),
    }
    const daily = toMinorUnits(i?.dailyBudget)
    const life = toMinorUnits(i?.lifetimeBudget)
    if (daily) params.daily_budget = daily
    else if (life) params.lifetime_budget = life
    const bid = toMinorUnits(i?.bidAmount)
    if (bid) params.bid_amount = bid
    const resp = await graphWrite(creds, `${adAccountId}/adsets`, params)
    return { ok: true, id: String(resp.id ?? ""), name, campaignId }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function updateAdSet(i: {
  __credentials?: Record<string, string>; id?: string; name?: string; status?: string
  dailyBudget?: number | string; lifetimeBudget?: number | string; bidAmount?: number | string; optimizationGoal?: string
}) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the ad set id." }
  const params: Record<string, unknown> = {}
  if (i?.name) params.name = String(i.name)
  if (i?.status) params.status = String(i.status).toUpperCase()
  if (i?.optimizationGoal) params.optimization_goal = String(i.optimizationGoal).toUpperCase()
  const daily = toMinorUnits(i?.dailyBudget)
  const life = toMinorUnits(i?.lifetimeBudget)
  if (daily) params.daily_budget = daily
  if (life) params.lifetime_budget = life
  const bid = toMinorUnits(i?.bidAmount)
  if (bid) params.bid_amount = bid
  if (!Object.keys(params).length) return { ok: false, error: "no_changes", actionRequired: "Pass at least one field to update (name, status, dailyBudget, bidAmount…)." }
  try {
    await graphWrite(creds, id, params)
    return { ok: true, id, updated: Object.keys(params) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function setAdSetStatus(i: { __credentials?: Record<string, string>; id?: string; status?: string; paused?: boolean }) {
  const status = i?.status ? String(i.status).toUpperCase() : i?.paused ? "PAUSED" : "ACTIVE"
  return updateAdSet({ __credentials: i?.__credentials, id: i?.id, status })
}

export async function duplicateAdSet(i: { __credentials?: Record<string, string>; id?: string; statusOption?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the ad set id to duplicate." }
  try {
    const resp = await graphWrite(creds, `${id}/copies`, { deep_copy: true, status_option: String(i?.statusOption ?? "PAUSED").toUpperCase() })
    return { ok: true, copiedId: String(resp.copied_object_id ?? resp.id ?? ""), source: id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function deleteAdSet(i: { __credentials?: Record<string, string>; id?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the ad set id to delete." }
  try {
    await graphWrite(creds, id, {}, "DELETE")
    return { ok: true, deleted: id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  Ad lifecycle (write) — rename / status / duplicate / delete
//  (Creating a brand-new ad needs a creative; that lands with the creatives layer.)
// ════════════════════════════════════════════════════════════════════════════

export async function updateAd(i: { __credentials?: Record<string, string>; id?: string; name?: string; status?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the ad id." }
  const params: Record<string, unknown> = {}
  if (i?.name) params.name = String(i.name)
  if (i?.status) params.status = String(i.status).toUpperCase()
  if (!Object.keys(params).length) return { ok: false, error: "no_changes", actionRequired: "Pass name and/or status to update." }
  try {
    await graphWrite(creds, id, params)
    return { ok: true, id, updated: Object.keys(params) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function setAdStatus(i: { __credentials?: Record<string, string>; id?: string; status?: string; paused?: boolean }) {
  const status = i?.status ? String(i.status).toUpperCase() : i?.paused ? "PAUSED" : "ACTIVE"
  return updateAd({ __credentials: i?.__credentials, id: i?.id, status })
}

export async function duplicateAd(i: { __credentials?: Record<string, string>; id?: string; statusOption?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the ad id to duplicate." }
  try {
    const resp = await graphWrite(creds, `${id}/copies`, { status_option: String(i?.statusOption ?? "PAUSED").toUpperCase() })
    return { ok: true, copiedId: String(resp.copied_object_id ?? resp.id ?? ""), source: id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function deleteAd(i: { __credentials?: Record<string, string>; id?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the ad id to delete." }
  try {
    await graphWrite(creds, id, {}, "DELETE")
    return { ok: true, deleted: id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  Audience lifecycle (write) — build lookalike / rename / delete
//  (Custom audiences from a customer file or pixel rule land with the data layer.)
// ════════════════════════════════════════════════════════════════════════════

export async function createLookalike(i: {
  __credentials?: Record<string, string>; accountID?: string; name?: string; sourceAudienceId?: string; country?: string; ratio?: number
}) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const source = String(i?.sourceAudienceId ?? "").trim()
  if (!source) return { ok: false, error: "missing_source", actionRequired: "Provide the sourceAudienceId to base the lookalike on." }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const country = String(i?.country ?? "US").toUpperCase()
    const ratioRaw = Number(i?.ratio)
    const ratio = Number.isFinite(ratioRaw) && ratioRaw > 0 && ratioRaw <= 0.2 ? ratioRaw : 0.01
    const params: Record<string, unknown> = {
      name: String(i?.name ?? "").trim() || `Lookalike (${country})`,
      subtype: "LOOKALIKE",
      origin_audience_id: source,
      lookalike_spec: { type: "similarity", country, ratio },
    }
    const resp = await graphWrite(creds, `${adAccountId}/customaudiences`, params)
    return { ok: true, id: String(resp.id ?? ""), name: params.name, source }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function updateAudience(i: { __credentials?: Record<string, string>; id?: string; name?: string; description?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the audience id." }
  const params: Record<string, unknown> = {}
  if (i?.name) params.name = String(i.name)
  if (i?.description) params.description = String(i.description)
  if (!Object.keys(params).length) return { ok: false, error: "no_changes", actionRequired: "Pass name and/or description to update." }
  try {
    await graphWrite(creds, id, params)
    return { ok: true, id, updated: Object.keys(params) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function deleteAudience(i: { __credentials?: Record<string, string>; id?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the audience id to delete." }
  try {
    await graphWrite(creds, id, {}, "DELETE")
    return { ok: true, deleted: id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// The account's Meta pixels (event sources) — used to build website audiences.
export async function listPixels(i: { __credentials?: Record<string, string>; accountID?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, pixels: [] }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const pixels = (await graphAll(creds, `${adAccountId}/adspixels`, { fields: "id,name,last_fired_time" })).map((row) => {
      return { id: String(row.id), name: String(row.name ?? "Pixel"), lastFired: String(row.last_fired_time ?? "") }
    })
    const result = { ok: true, pixels }
    await saveFetchedCache("pixels", adAccountId, {}, result).catch(() => undefined)
    return result
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), pixels: [] }
  }
}

// Create a WEBSITE custom audience (retarget pixel traffic). Rule = all pixel
// visitors, or only those whose URL contains `urlContains`, kept for retentionDays.
export async function createWebsiteAudience(i: {
  __credentials?: Record<string, string>; accountID?: string; name?: string; pixelId?: string; retentionDays?: number | string; urlContains?: string
}) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const name = String(i?.name ?? "").trim()
  if (!name) return { ok: false, error: "missing_name", actionRequired: "Provide an audience name." }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    let pixelId = String(i?.pixelId ?? "").trim()
    if (!pixelId) {
      const px = await graph(creds, `${adAccountId}/adspixels`, { fields: "id", limit: "1" })
      pixelId = String((Array.isArray(px.data) && px.data[0] ? (px.data[0] as Record<string, unknown>).id : "") ?? "")
    }
    if (!pixelId) return { ok: false, error: "no_pixel", actionRequired: "This account has no Meta pixel. Create one in Events Manager, then retry." }
    const retentionDays = num(i?.retentionDays) > 0 ? Math.min(num(i?.retentionDays), 180) : 30
    const urlContains = String(i?.urlContains ?? "").trim()
    const ruleEntry: Record<string, unknown> = { event_sources: [{ type: "pixel", id: pixelId }], retention_seconds: retentionDays * 86400 }
    if (urlContains) ruleEntry.filter = { operator: "and", filters: [{ field: "url", operator: "i_contains", value: urlContains }] }
    const rule = { inclusions: { operator: "or", rules: [ruleEntry] } }
    const resp = await graphWrite(creds, `${adAccountId}/customaudiences`, {
      name,
      subtype: "WEBSITE",
      retention_days: retentionDays,
      rule: JSON.stringify(rule),
      prefill: 1,
    })
    return { ok: true, id: String(resp.id ?? ""), name, pixelId, retentionDays }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// Full detail for tracking one audience (size, retention, delivery + operation
// status, source, timestamps).
export async function getAudience(i: { __credentials?: Record<string, string>; id?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const id = String(i?.id ?? "").trim()
  if (!id) return { ok: false, error: "missing_id", actionRequired: "Provide the audience id." }
  try {
    const a = await graph(creds, id, {
      fields: "id,name,subtype,description,approximate_count_lower_bound,approximate_count_upper_bound,retention_days,delivery_status,operation_status,time_created,time_updated,data_source,lookalike_spec",
    })
    const lo = num(a.approximate_count_lower_bound)
    const hi = num(a.approximate_count_upper_bound)
    const isoFromSecs = (v: unknown) => (num(v) > 0 ? new Date(num(v) * 1000).toISOString() : "")
    const delivery = a.delivery_status as Record<string, unknown> | undefined
    const operation = a.operation_status as Record<string, unknown> | undefined
    const lookalike = a.lookalike_spec as Record<string, unknown> | undefined
    return {
      ok: true,
      audience: {
        id: String(a.id),
        name: String(a.name ?? ""),
        subtype: String(a.subtype ?? ""),
        description: String(a.description ?? ""),
        sizeLower: lo,
        sizeUpper: hi,
        size: hi || lo || 0,
        retentionDays: num(a.retention_days),
        deliveryStatus: String(delivery?.description ?? delivery?.code ?? ""),
        operationStatus: String(operation?.description ?? operation?.code ?? ""),
        country: String(lookalike?.country ?? ""),
        ratio: num(lookalike?.ratio),
        createdAt: isoFromSecs(a.time_created),
        updatedAt: isoFromSecs(a.time_updated),
      },
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  Ad creation + creatives — build a real single-image link ad end to end:
//  pick a Page (ad identity) + an image (URL or existing hash) + copy + link,
//  create the ad creative, then create the ad inside an ad set.
// ════════════════════════════════════════════════════════════════════════════

// Facebook Pages the token can use as ad identity (+ any linked Instagram account).
export async function listPages(i: { __credentials?: Record<string, string> }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, pages: [] }
  try {
    const pages = (await graphAll(creds, "me/accounts", { fields: "id,name,instagram_business_account{id,username}" })).map((row) => {
      const ig = row.instagram_business_account as Record<string, unknown> | undefined
      return { id: String(row.id), name: String(row.name ?? "Page"), instagramId: ig ? String(ig.id ?? "") : "", instagramUsername: ig ? String(ig.username ?? "") : "" }
    })
    const result = { ok: true, pages }
    await saveFetchedCache("pages", "me", {}, result).catch(() => undefined)
    return result
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), pages: [] }
  }
}

// Images already uploaded to the ad account (so the user can reuse a creative image).
export async function listAdImages(i: { __credentials?: Record<string, string>; accountID?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, images: [] }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const images = (await graphAll(creds, `${adAccountId}/adimages`, { fields: "hash,name,url,permalink_url" })).map((row) => {
      return { hash: String(row.hash ?? ""), name: String(row.name ?? ""), url: String(row.url ?? row.permalink_url ?? "") }
    })
    const result = { ok: true, images }
    await saveFetchedCache("ad_images", adAccountId, {}, result).catch(() => undefined)
    return result
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), images: [] }
  }
}

// Create a single-image link ad: build the ad creative (object_story_spec) then
// the ad in the chosen ad set. Image comes from a public URL (picture) or an
// existing image hash. Starts PAUSED.
export async function createAd(i: {
  __credentials?: Record<string, string>; accountID?: string; adsetId?: string; name?: string
  pageId?: string; instagramActorId?: string; message?: string; link?: string; headline?: string; description?: string
  imageUrl?: string; imageHash?: string; callToAction?: string; status?: string
}) {
  const creds = await resolveCreds(i)
  if (!creds) return NOT_CONNECTED
  const adsetId = String(i?.adsetId ?? "").trim()
  const name = String(i?.name ?? "").trim()
  const pageId = String(i?.pageId ?? "").trim()
  const link = String(i?.link ?? "").trim()
  const imageUrl = String(i?.imageUrl ?? "").trim()
  const imageHash = String(i?.imageHash ?? "").trim()
  if (!adsetId) return { ok: false, error: "missing_adset", actionRequired: "Provide the adsetId the ad goes into." }
  if (!name) return { ok: false, error: "missing_name", actionRequired: "Provide an ad name." }
  if (!pageId) return { ok: false, error: "missing_page", actionRequired: "Provide a pageId (the Facebook Page the ad runs from) — list them with meta_ads.list_pages." }
  if (!link) return { ok: false, error: "missing_link", actionRequired: "Provide a destination link (URL)." }
  if (!imageUrl && !imageHash) return { ok: false, error: "missing_image", actionRequired: "Provide an imageUrl (public) or imageHash for the creative." }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const linkData: Record<string, unknown> = {
      link,
      message: String(i?.message ?? ""),
      name: String(i?.headline ?? ""),
      description: String(i?.description ?? ""),
    }
    if (imageHash) linkData.image_hash = imageHash
    else linkData.picture = imageUrl
    const cta = String(i?.callToAction ?? "").toUpperCase()
    if (cta && cta !== "NO_BUTTON") linkData.call_to_action = { type: cta, value: { link } }
    const storySpec: Record<string, unknown> = { page_id: pageId, link_data: linkData }
    if (i?.instagramActorId) storySpec.instagram_actor_id = String(i.instagramActorId)
    const creative = await graphWrite(creds, `${adAccountId}/adcreatives`, { name: `${name} · creative`, object_story_spec: storySpec })
    const creativeId = String(creative.id ?? "")
    if (!creativeId) return { ok: false, error: "creative_failed", actionRequired: "Meta did not return a creative id." }
    const adResp = await graphWrite(creds, `${adAccountId}/ads`, {
      name,
      adset_id: adsetId,
      creative: { creative_id: creativeId },
      status: String(i?.status ?? "PAUSED").toUpperCase(),
    })
    return { ok: true, adId: String(adResp.id ?? ""), creativeId, name }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

// ── Expanded Meta Marketing API surface (official Graph API edges) ─────────────
// All read-only; each joins the object with its /insights for the time window.

// Common insight metrics, reused for adset/ad/breakdown rows.
function metrics(ins: Record<string, unknown>) {
  const spend = round2(num(ins.spend))
  const conversions = conversionsOf(ins)
  return {
    spend,
    impressions: num(ins.impressions),
    clicks: num(ins.clicks),
    ctr: round2(num(ins.ctr)),
    cpc: round2(num(ins.cpc)),
    conversions,
    roas: roasOf(ins),
    costPerConversion: conversions ? round2(spend / conversions) : 0,
  }
}

// Ad sets on the account (or within a campaign), joined with adset-level insights.
export async function listAdSets(i: { __credentials?: Record<string, string>; rangeDays?: number | string; campaignId?: string; status?: string; accountID?: string; since?: string; until?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, adsets: [] }
  try {
    const tr = timeRange(i?.rangeDays, i?.since, i?.until)
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const parent = String(i?.campaignId ?? "").trim() || adAccountId
    const adsetRows = await graphAll(creds, `${parent}/adsets`, { fields: "id,name,status,optimization_goal,billing_event,daily_budget,campaign_id,updated_time" })
    const insightRows = await graphAll(creds, `${adAccountId}/insights`, { level: "adset", fields: "adset_id,spend,impressions,clicks,ctr,cpc,actions,purchase_roas", time_range: tr })
    const byId: Record<string, Record<string, unknown>> = {}
    for (const row of insightRows) byId[String(row.adset_id)] = row
    const want = String(i?.status ?? "").toUpperCase()
    const adsets = adsetRows
      .filter((c) => !want || String(c.status).toUpperCase() === want)
      .map((c) => ({ id: String(c.id), name: String(c.name ?? "Untitled"), status: String(c.status ?? ""), optimizationGoal: String(c.optimization_goal ?? ""), billingEvent: String(c.billing_event ?? ""), dailyBudget: num(c.daily_budget), campaignId: String(c.campaign_id ?? ""), updatedAt: String(c.updated_time ?? ""), ...metrics(byId[String(c.id)] ?? {}) }))
    const result = { ok: true, adsets }
    await saveFetchedCache("adsets", adAccountId, { parent, timeRange: tr, status: want }, result).catch(() => undefined)
    return result
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e), adsets: [] } }
}

// Ads on the account (or within an ad set), with creative image + insights.
export async function listAds(i: { __credentials?: Record<string, string>; rangeDays?: number | string; adsetId?: string; status?: string; accountID?: string; since?: string; until?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, ads: [] }
  try {
    const tr = timeRange(i?.rangeDays, i?.since, i?.until)
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const parent = String(i?.adsetId ?? "").trim() || adAccountId
    const adRows = await graphAll(creds, `${parent}/ads`, { fields: "id,name,status,effective_status,adset_id,creative{thumbnail_url,image_url,image_hash,video_id,effective_object_story_id,object_story_spec,asset_feed_spec},updated_time" })
    const insightRows = await graphAll(creds, `${adAccountId}/insights`, { level: "ad", fields: "ad_id,spend,impressions,clicks,ctr,cpc,actions,purchase_roas", time_range: tr })
    const byId: Record<string, Record<string, unknown>> = {}
    for (const row of insightRows) byId[String(row.ad_id)] = row
    const want = String(i?.status ?? "").toUpperCase()
    const sourceAds = adRows
      .filter((c) => !want || String(c.status).toUpperCase() === want)
      .map((c) => {
        const cr = record(c.creative)
        return { ad: c, creative: cr, imageHash: creativeImageHash(cr), videoId: creativeVideoId(cr) }
      })
    const imageMeta = await adImageMetaByHash(creds, adAccountId, Array.from(new Set(sourceAds.map((item) => item.imageHash).filter(Boolean))).slice(0, 50))
    const videoMeta = await videoMetaById(creds, Array.from(new Set(sourceAds.map((item) => item.videoId).filter(Boolean))).slice(0, 50))
    const ads = sourceAds.map((item) => {
      const image = record(imageMeta[item.imageHash])
      const video = record(videoMeta[item.videoId])
      return {
        id: String(item.ad.id),
        name: String(item.ad.name ?? "Untitled"),
        status: String(item.ad.status ?? ""),
        effectiveStatus: String(item.ad.effective_status ?? ""),
        adsetId: String(item.ad.adset_id ?? ""),
        thumbnailUrl: String(item.creative.thumbnail_url ?? ""),
        imageUrl: firstText(image.url, image.permalink_url, video.picture, creativeImageUrl(item.creative)),
        videoUrl: firstText(video.source),
        videoId: item.videoId,
        mediaType: item.videoId ? "video" : "image",
        permalinkUrl: firstText(video.permalink_url),
        imageHash: item.imageHash,
        updatedAt: String(item.ad.updated_time ?? ""),
        ...metrics(byId[String(item.ad.id)] ?? {}),
      }
    })
    const result = { ok: true, ads }
    await saveFetchedCache("ads", adAccountId, { parent, timeRange: tr, status: want }, result).catch(() => undefined)
    return result
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e), ads: [] } }
}

// Insights broken down by a dimension (platform | placement | demographics | age |
// gender | country | region | device). Powers the dashboard breakdown panels.
export async function insightsBreakdown(i: { __credentials?: Record<string, string>; rangeDays?: number | string; breakdown?: string; accountID?: string; since?: string; until?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, rows: [] }
  const allowed: Record<string, string> = {
    platform: "publisher_platform",
    placement: "publisher_platform,platform_position",
    demographics: "age,gender",
    age: "age",
    gender: "gender",
    country: "country",
    region: "region",
    device: "impression_device",
  }
  const key = String(i?.breakdown ?? "platform").toLowerCase()
  const breakdowns = allowed[key] ?? "publisher_platform"
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const rows = (await graphAll(creds, `${adAccountId}/insights`, { fields: "spend,impressions,clicks,ctr,cpc,actions,purchase_roas", breakdowns, time_range: timeRange(i?.rangeDays, i?.since, i?.until) }))
      .map((r) => { const row = r as Record<string, unknown>; const label = breakdowns.split(",").map((b) => String(row[b] ?? "")).filter(Boolean).join(" · "); return { label: label || "—", ...metrics(row) } })
      .sort((a, b) => b.spend - a.spend)
    const result = { ok: true, breakdown: key, dimension: breakdowns, rows }
    await saveFetchedCache("insights_breakdown", adAccountId, { breakdown: key, timeRange: timeRange(i?.rangeDays, i?.since, i?.until) }, result).catch(() => undefined)
    return result
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e), rows: [] } }
}

// Daily spend/results trend for a chart (time_increment=1).
export async function spendTrend(i: { __credentials?: Record<string, string>; rangeDays?: number | string; accountID?: string; since?: string; until?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, points: [] }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const points = (await graphAll(creds, `${adAccountId}/insights`, { fields: "spend,impressions,clicks,actions,purchase_roas", time_increment: "1", time_range: timeRange(i?.rangeDays, i?.since, i?.until) })).map((r) => { const row = r as Record<string, unknown>; return { date: String(row.date_start ?? ""), spend: round2(num(row.spend)), impressions: num(row.impressions), clicks: num(row.clicks), conversions: conversionsOf(row), roas: roasOf(row) } })
    const result = { ok: true, points }
    await saveFetchedCache("spend_trend", adAccountId, { timeRange: timeRange(i?.rangeDays, i?.since, i?.until) }, result).catch(() => undefined)
    return result
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e), points: [] } }
}

// Custom + saved audiences on the account.
export async function listAudiences(i: { __credentials?: Record<string, string>; accountID?: string }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, audiences: [] }
  try {
    const adAccountId = await scopedAccountId(creds, i?.accountID)
    const audiences = (await graphAll(creds, `${adAccountId}/customaudiences`, { fields: "id,name,subtype,approximate_count_lower_bound,approximate_count_upper_bound,delivery_status,time_updated" })).map((row) => {
      const lo = num(row.approximate_count_lower_bound)
      const hi = num(row.approximate_count_upper_bound)
      return { id: String(row.id), name: String(row.name ?? "Audience"), subtype: String(row.subtype ?? ""), size: hi || lo || 0, status: String((row.delivery_status as Record<string, unknown> | undefined)?.code ?? ""), updatedAt: String(row.time_updated ?? "") }
    })
    const result = { ok: true, audiences }
    await saveFetchedCache("audiences", adAccountId, {}, result).catch(() => undefined)
    return result
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e), audiences: [] } }
}

// Ad accounts the connected token can manage (account switcher / discovery).
export async function listAdAccounts(i: { __credentials?: Record<string, string> }) {
  const creds = await resolveCreds(i)
  if (!creds) return { ...NOT_CONNECTED, accounts: [] }
  try {
    const accounts = (await graphAll(creds, "me/adaccounts", { fields: "id,name,account_status,currency,amount_spent,balance" })).map((row) => {
      return { id: String(row.id), accountId: accountId(row.id), name: String(row.name ?? ""), status: num(row.account_status), currency: String(row.currency ?? "USD"), amountSpent: round2(num(row.amount_spent) / 100), balance: round2(num(row.balance) / 100) }
    })
    const result = { ok: true, accounts }
    await saveFetchedCache("ad_accounts", "me", {}, result).catch(() => undefined)
    return result
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e), accounts: [] } }
}

// ════════════════════════════════════════════════════════════════════════════
//  Multi-account token store (output/meta-ads/state/meta.json) — add tokens, switch accounts
// ════════════════════════════════════════════════════════════════════════════

export type StoredAccount = { id: string; name: string; currency: string; timezoneName: string; status: number }
export type StoredConnection = { id: string; label: string; token: string; accounts: StoredAccount[]; addedAt: number; ownerId?: string; ownerName?: string }
export type CachedMetaData = { fetchedAt: number; accountId: string; params?: Record<string, string>; data: unknown }
export type MetaStore = { version: 1; connections: StoredConnection[]; activeAccountId: string; cached?: Record<string, CachedMetaData> }

function folderDir(): string {
  return path.dirname(path.dirname(fileURLToPath(import.meta.url))) // …/meta-ads/Scripts/app.ts → …/meta-ads
}
function stateFile(): string {
  return path.join(pluginOutputDir(folderDir()), "state", "meta.json")
}
function installedPluginFolder() {
  return folderDir().includes(`${path.sep}.openanalyst${path.sep}plugins${path.sep}`)
}
function tokenLast4Of(token: string): string {
  const t = String(token ?? "")
  return t.length >= 4 ? t.slice(-4) : t
}

let writeChain: Promise<void> = Promise.resolve()
function hasAccountOverlap(a: StoredConnection, b: StoredConnection): boolean {
  const bIds = new Set(b.accounts.map((account) => account.id))
  return a.accounts.some((account) => bIds.has(account.id))
}
function hasSameOwner(a: StoredConnection, b: StoredConnection): boolean {
  return Boolean(a.ownerId && b.ownerId && a.ownerId === b.ownerId)
}
function replacesConnection(a: StoredConnection, b: StoredConnection): boolean {
  return a.token === b.token || hasSameOwner(a, b) || hasAccountOverlap(a, b)
}
function normalizeConnection(c: StoredConnection): StoredConnection | undefined {
  const token = String(c.token ?? "")
  const accounts = (Array.isArray(c.accounts) ? c.accounts : [])
    .map((a) => ({ id: accountId(a.id), name: String(a.name ?? accountId(a.id)), currency: String(a.currency ?? ""), timezoneName: String(a.timezoneName ?? ""), status: num(a.status) }))
    .filter((a) => a.id && a.id !== "act_")
    .reduce((items, account) => [...items.filter((item) => item.id !== account.id), account], [] as StoredAccount[])
  if (!token || !accounts.length) return undefined
  const ownerId = String(c.ownerId ?? "").trim()
  const ownerName = String(c.ownerName ?? "").trim()
  return {
    id: String(c.id || `conn_${tokenLast4Of(token)}_${accounts[0].id.replace("act_", "")}`),
    label: String(c.label ?? "").trim() || ownerName || accounts[0].name,
    token,
    accounts,
    addedAt: num(c.addedAt) || Date.now(),
    ...(ownerId ? { ownerId } : {}),
    ...(ownerName ? { ownerName } : {}),
  }
}
function normalizeCachedMetaData(value: unknown): CachedMetaData | undefined {
  const item = record(value)
  const fetchedAt = num(item.fetchedAt)
  const rawAccount = String(item.accountId ?? "").trim()
  const account = rawAccount === "me" ? "me" : accountId(rawAccount)
  if (!fetchedAt || !account || account === "act_" || item.data === undefined) return undefined
  const params = Object.fromEntries(
    Object.entries(record(item.params))
      .map(([key, value]) => [key, String(value ?? "")] as const)
      .filter((entry) => entry[1]),
  )
  return {
    fetchedAt,
    accountId: account,
    ...(Object.keys(params).length ? { params } : {}),
    data: item.data,
  }
}
function normalizeCachedMeta(value: unknown): Record<string, CachedMetaData> | undefined {
  const entries = Object.entries(record(value))
    .map(([key, item]) => [key, normalizeCachedMetaData(item)] as const)
    .filter((entry): entry is readonly [string, CachedMetaData] => Boolean(entry[1]))
  return entries.length ? Object.fromEntries(entries) : undefined
}
export function normalizeMetaStore(store: MetaStore): MetaStore {
  const connections = (Array.isArray(store.connections) ? store.connections : [])
    .map(normalizeConnection)
    .filter((connection): connection is StoredConnection => Boolean(connection))
    .reduce((items, connection) => [...items.filter((item) => !replacesConnection(item, connection)), connection], [] as StoredConnection[])
  const activeAccountId = accountId(store.activeAccountId)
  const cached = normalizeCachedMeta(store.cached)
  const normalized = { version: 1 as const, connections, activeAccountId, ...(cached ? { cached } : {}) }
  return {
    ...normalized,
    activeAccountId: activeAccountId && activeAccountId !== "act_" && connectionForAccount(normalized, activeAccountId) ? activeAccountId : connections[0]?.accounts[0]?.id ?? "",
  }
}
async function loadStore(): Promise<MetaStore> {
  try {
    const parsed = JSON.parse(await readFile(stateFile(), "utf8")) as Partial<MetaStore>
    return normalizeMetaStore({
      version: 1,
      connections: Array.isArray(parsed.connections) ? (parsed.connections as StoredConnection[]) : [],
      activeAccountId: String(parsed.activeAccountId ?? ""),
      cached: parsed.cached,
    })
  } catch {
    return { version: 1, connections: [], activeAccountId: "" }
  }
}
async function saveStore(s: MetaStore): Promise<void> {
  const run = async () => {
    const file = stateFile()
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, JSON.stringify(s, null, 2), "utf8")
  }
  writeChain = writeChain.then(run, run)
  return writeChain
}

function cacheKey(kind: string, params: Record<string, unknown>) {
  return `${kind}:${JSON.stringify(Object.entries(params)
    .filter((entry) => entry[1] !== undefined && entry[1] !== null && entry[1] !== "")
    .map(([key, value]) => [key, String(value)] as const)
    .sort(([left], [right]) => left.localeCompare(right)))}`
}
async function saveFetchedCache(kind: string, account: string, params: Record<string, unknown>, data: unknown) {
  const normalizedAccount = account === "me" ? "me" : accountId(account)
  if (!installedPluginFolder() || !normalizedAccount || normalizedAccount === "act_" || data === undefined) return
  const s = await loadStore()
  s.cached = {
    ...(s.cached ?? {}),
    [cacheKey(kind, { accountId: normalizedAccount, ...params })]: {
      fetchedAt: Date.now(),
      accountId: normalizedAccount,
      params: Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value ?? "")]).filter((entry) => entry[1])),
      data,
    },
  }
  await saveStore(s)
}

function connectionForAccount(s: MetaStore, acct: string): StoredConnection | undefined {
  return s.connections.find((c) => c.accounts.some((a) => a.id === acct))
}
function activeConnection(s: MetaStore): StoredConnection | undefined {
  return connectionForAccount(s, s.activeAccountId) ?? s.connections[0]
}

// Resolve the creds the read tools use: prefer the active stored token + the
// target account (an explicit accountID that belongs to a stored connection, else
// the active one). Fall back to the engine-injected __credentials when the store
// is empty — so the legacy single-account connection still works.
async function resolveCreds(i: { __credentials?: Record<string, string>; accountID?: unknown }): Promise<MetaCreds | undefined> {
  const s = await loadStore()
  if (s.connections.length) {
    const wanted = accountId((i as { accountID?: unknown })?.accountID)
    let conn: StoredConnection | undefined
    let acct = ""
    if (wanted && wanted !== "act_") {
      conn = connectionForAccount(s, wanted)
      if (conn) acct = wanted
    }
    if (!conn) {
      conn = activeConnection(s)
      acct = (s.activeAccountId && connectionForAccount(s, s.activeAccountId) ? s.activeAccountId : conn?.accounts[0]?.id) ?? ""
    }
    if (conn) return acct && acct !== "act_" ? { adAccountId: acct, accessToken: conn.token } : { accessToken: conn.token }
  }
  return metaCreds(i)
}

// Validate a Marketing-API access token, fetch its ad accounts, and STORE it as a
// connection (set active to the first account if nothing is active yet). The UI's
// "Connect account" calls this with { accessToken }.
export async function connection(i: { accessToken?: string; label?: string }) {
  const token = cleanToken(i?.accessToken)
  if (!token) return { ok: false, connected: false, error: "Paste a Meta Marketing API access token." }
  let accounts: StoredAccount[]
  let profile: Record<string, unknown> = {}
  try {
    profile = record(await graph({ accessToken: token }, "me", { fields: "id,name" }).catch(() => ({})))
    accounts = (await graphAll({ accessToken: token }, "me/adaccounts", { fields: "id,name,currency,timezone_name,account_status" }))
      .map((a) => {
        return { id: accountId(a.id), name: String(a.name ?? accountId(a.id)), currency: String(a.currency ?? ""), timezoneName: String(a.timezone_name ?? ""), status: num(a.account_status) }
      })
      .filter((a) => a.id && a.id !== "act_")
  } catch (e) {
    return { ok: false, connected: false, error: e instanceof Error ? e.message : "Could not validate this token." }
  }
  if (!accounts.length) return { ok: false, connected: false, error: "This token has no ad accounts. Use a Marketing API token with ads_read / read_insights." }
  const s = await loadStore()
  const conn: StoredConnection = {
    id: "conn_" + tokenLast4Of(token) + "_" + accounts[0].id.replace("act_", ""),
    label: String(i?.label ?? "").trim() || text(profile.name) || accounts[0].name,
    token,
    accounts,
    addedAt: Date.now(),
    ...(text(profile.id) ? { ownerId: text(profile.id) } : {}),
    ...(text(profile.name) ? { ownerName: text(profile.name) } : {}),
  }
  s.connections = [...s.connections.filter((c) => !replacesConnection(c, conn)), conn]
  if (!s.activeAccountId || !connectionForAccount(s, s.activeAccountId)) s.activeAccountId = accounts[0].id
  await saveStore(s)
  const active = accounts.find((a) => a.id === s.activeAccountId) ?? accounts[0]
  return {
    ok: true,
    connected: true,
    account: { id: active.id, name: active.name, currency: active.currency, timezone_name: active.timezoneName },
    adAccountId: active.id,
    accountName: active.name,
    currency: active.currency,
    tokenLast4: tokenLast4Of(token),
    accountsFound: accounts.length,
  }
}

// Compat: the UI calls connect() after connection() to "sync the folder
// credential". In the plugin-managed model the token is already in the store, so
// this is a success no-op.
export async function connect(_i: { accessToken?: string; credentialLabel?: string }) {
  return { ok: true }
}

// Current connection status + the FULL list of connections/accounts (tokens
// MASKED to last-4) for the multi-account switcher UI.
export async function connectionStatus(i?: { __credentials?: Record<string, string>; accountID?: unknown }) {
  const s = await loadStore()
  const conn = activeConnection(s)
  const connections = s.connections.map((c) => ({
    id: c.id,
    label: c.label,
    ownerId: c.ownerId ?? "",
    ownerName: c.ownerName ?? "",
    tokenLast4: tokenLast4Of(c.token),
    accounts: c.accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency, status: a.status, active: a.id === s.activeAccountId })),
  }))
  if (!conn) {
    // No entry in this plugin's multi-account store yet: the standard connect flow
    // saves the token to the OpenAnalyst credential vault (engine-injected as
    // __credentials), not this store. Fall back to it and resolve the account so the
    // account view shows the live connection — mirrors resolveCreds()/summary().
    const creds = metaCreds(i ?? {})
    if (creds) {
      try {
        const account = await scopedAccountDetails(creds, (i as { accountID?: unknown } | undefined)?.accountID)
        return {
          connected: true,
          account: { id: account.id, name: account.name, currency: account.currency },
          adAccountId: account.id,
          accountName: account.name,
          currency: account.currency,
          tokenLast4: "",
          activeAccountId: account.id,
          connections,
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e)
        // An expired/invalid token is NOT transient — report disconnected so the
        // account card prompts a reconnect instead of showing a fake-connected
        // state where every read then fails. A rate-limit (or other transient)
        // keeps connected so the UI doesn't flip spuriously.
        if (/access token|oauthexception|session has expired|code 190|invalid.*token|malformed/i.test(msg)) {
          return { connected: false, error: msg, needsReconnect: true, activeAccountId: "", connections }
        }
        return { connected: true, accountName: "", adAccountId: "", currency: "USD", tokenLast4: "", activeAccountId: "", connections }
      }
    }
    return { connected: false, activeAccountId: "", connections }
  }
  const active = conn.accounts.find((a) => a.id === s.activeAccountId) ?? conn.accounts[0]
  return {
    connected: true,
    account: { id: active.id, name: active.name, currency: active.currency, timezone_name: active.timezoneName },
    adAccountId: active.id,
    accountName: active.name,
    currency: active.currency,
    tokenLast4: tokenLast4Of(conn.token),
    activeAccountId: s.activeAccountId,
    connections,
  }
}

// Switch the active ad account (must belong to a stored connection's token).
export async function switchAccount(i: { accountID?: string; accountId?: string }) {
  const target = accountId(i?.accountID ?? i?.accountId)
  if (!target || target === "act_") return { ok: false, error: "accountID is required." }
  const s = await loadStore()
  if (!connectionForAccount(s, target)) return { ok: false, error: `No configured Meta ad account ${target}. Add its access token first.` }
  s.activeAccountId = target
  await saveStore(s)
  return { ok: true, activeAccountId: target }
}

// Remove a stored token + its accounts.
export async function removeConnection(i: { connectionId?: string }) {
  const cid = String(i?.connectionId ?? "").trim()
  if (!cid) return { ok: false, error: "connectionId is required." }
  const s = await loadStore()
  const target = s.connections.find((c) => c.id === cid)
  if (!target) return { ok: false, error: `No connection "${cid}".` }
  s.connections = s.connections.filter((c) => c.id !== cid && !replacesConnection(c, target))
  if (!connectionForAccount(s, s.activeAccountId)) s.activeAccountId = s.connections[0]?.accounts[0]?.id ?? ""
  await saveStore(s)
  return { ok: true, removed: cid, activeAccountId: s.activeAccountId }
}

// Cheap change token (output/meta-ads/state/meta.json mtime) for the host's live-sync poll.
export async function dataVersion(): Promise<{ version: number }> {
  try {
    const st = await stat(stateFile())
    return { version: Math.floor(st.mtimeMs) }
  } catch {
    return { version: 0 }
  }
}
