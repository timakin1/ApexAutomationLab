// email/app.ts — THE COHESIVE APP-MODULE for the campaign-email plugin.
//
// This is the plugin's whole "brain", ported from origin/main's
// packages/plugin-email/src/index.ts into the file-defined architecture under
// the strict BINDING-AUTH model:
//
//   • The LOCAL brain lives here as NAMED async exports `(inputs)=>result`:
//       - a portable JSON UI-state store (output/email/state/ui.json) replacing the origin's
//         email_workspace SQLite (email.db / table email_ui_state) — it persists
//         ONLY the selectedCampaignId, the single piece of UI state that gates
//         whether the per-campaign expand reads run.
//       - the pure compose/summary helpers (campaignRows/senderRows/templateRows/
//         domainRows+identityRow/ruleRows/health+funnel/delivery timeline) that
//         were pure functions of fetched 10x JSON — they take the http tool's
//         returned `.data` (or the {ok,status,data} envelope) and transform it.
//       - the confirmed-gate + payload-build validators (campaign create,
//         structure upsert, domain reconcile, rule create/update/delete, sender
//         upsert, template create/update) that were `requireConfirmed` +
//         `rulePayload`/`templatePayload`/`senderUpsert` guards. They run FIRST
//         and the runtime only calls the matching http write tool when ok:true.
//
//   • Every 10x read/write is a THIN http tool (tools/*.md, binding: http),
//     auto-authed by executeHttpTool (control-plane JWT; :handle auto-resolves).
//     There is intentionally NO send tool — the origin never POSTed
//     /email/messages and the port preserves that (messages is GET-only).
//
// Mirrors crm-store.ts / entries-store.ts persistence (load→mutate→save queue,
// mkdir-on-demand, state travels in {project}/output/email/state).

import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { mirrorSnapshot, readPluginContext as readStoreContext } from "./plugin-store.ts"

// Plugin OUTPUTS live in {project}/output/<id>/ (mirrors the engine's pluginOutputDir);
// install/definition files stay in .openanalyst/plugins/<id>/. Derived from the plugin
// folder path so script-owned state lands where the engine migration also puts it.
function pluginOutputDir(folderDir: string): string {
  const marker = `${path.sep}.openanalyst${path.sep}plugins${path.sep}`
  const i = folderDir.indexOf(marker)
  if (i < 0) return folderDir
  return path.join(folderDir.slice(0, i), "output", path.basename(folderDir))
}

// ── Local UI-state store (output/email/state/ui.json) — replaces the email_ui_state table ────

export type UiState = { version: number; selectedCampaignId: string }

function stateFile(): string {
  // Installed plugin path → {project}/output/email/state/ui.json.
  return path.join(pluginOutputDir(path.dirname(path.dirname(fileURLToPath(import.meta.url)))), "state", "ui.json")
}

function seedState(): UiState {
  return { version: 1, selectedCampaignId: "" }
}

async function loadState(): Promise<UiState> {
  try {
    const parsed = JSON.parse(await readFile(stateFile(), "utf8")) as Partial<UiState>
    return { version: parsed.version ?? 1, selectedCampaignId: text(parsed.selectedCampaignId) }
  } catch {
    const seed = seedState()
    await saveState(seed)
    return seed
  }
}

// Single-file write serialized through a tiny in-process queue so concurrent
// writers (chat + UI) don't clobber — same pattern as crm-store.ts.
let writeChain: Promise<void> = Promise.resolve()
async function saveState(s: UiState): Promise<void> {
  const run = async () => {
    const file = stateFile()
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, JSON.stringify(s, null, 2), "utf8")
    // ADDITIVE mirror: copy a compact snapshot into the PROJECT-SCOPED store
    // (keyed by the runtime project dir via the engine handshake) so the main
    // chat / other plugins (e.g. CRM outreach) can read the email app's context
    // on demand. Best-effort — never affects the canonical ui.json write above.
    try {
      await mirrorSnapshot({
        pluginId: "email",
        snapshot: { selectedCampaignId: s.selectedCampaignId, version: s.version, updatedAt: Date.now() },
      })
    } catch {
      /* mirror is non-critical; ui.json remains the source of truth */
    }
  }
  writeChain = writeChain.then(run, run)
  return writeChain
}

// A cheap change token for the plugin's LOCAL state (output/email/state/ui.json mtime). The
// plugin-app host polls this and pushes "data-changed" to the UI when it moves,
// so local-state changes (e.g. the chat selecting a campaign) reflect live.
// NOTE: the campaigns/domains data is LIVE 10x (remote) — those views keep their
// own Refresh buttons; this token only reflects the local ui.json.
export async function dataVersion(): Promise<{ version: number }> {
  try {
    const st = await stat(stateFile())
    return { version: Math.floor(st.mtimeMs) }
  } catch {
    return { version: 0 }
  }
}

// ── value coercion (ported from the origin's text/optionalText/etc helpers) ─────

function text(value: unknown, fallback = ""): string {
  if (typeof value === "string" && value.trim()) return value.trim()
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  if (typeof value === "boolean") return String(value)
  return fallback
}
function optionalText(value: unknown): string | undefined {
  return text(value) || undefined
}
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}
function numberValue(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}
function booleanValue(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value
  if (value === "true") return true
  if (value === "false") return false
  return undefined
}
function cleanRecord(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, unknown] => entry[1] !== undefined && entry[1] !== ""),
  )
}
function parseJsonObject(value: unknown, fallback: Record<string, unknown> = {}): Record<string, unknown> {
  if (typeof value !== "string" || !value.trim()) return asRecord(value) || fallback
  try {
    return asRecord(JSON.parse(value))
  } catch {
    return fallback
  }
}
function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  if (typeof value !== "string" || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// `data` inputs arrive as the {ok,status,data} envelope from executeHttpTool
// (the live path), a JSON-string of that envelope, the bare provider payload
// ({ campaigns:[...] }), or already-an-array. Unwrap to the payload the origin's
// pure functions consumed (the `data` of tenxFetch's FetchResult). A top-level
// `data` whose value is an object/array is always the envelope's payload — the
// real 10x payloads never carry a top-level `data` array key themselves (they
// use campaigns/senders/templates/domains/rules/events/messages), so unwrapping
// it is safe.
function unwrap(value: unknown): unknown {
  let current: unknown = value
  if (typeof current === "string" && current.trim()) {
    try {
      current = JSON.parse(current)
    } catch {
      return value
    }
  }
  if (Array.isArray(current)) return current
  const record = asRecord(current)
  const inner = record.data
  if (inner !== undefined && (typeof inner === "object" || Array.isArray(inner))) return inner
  return current
}
function dataArray(value: unknown, keys: string[]): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.map(asRecord)
  const record = asRecord(value)
  return keys.flatMap((key) => asArray(record[key])).map(asRecord)
}

// ── The allowed sender local-part allow-set (ported verbatim) ───────────────────

const allowedSenderLocalParts = new Set(["noreply", "notifications", "calendar", "support", "hello"])

// ════════════════════════════════════════════════════════════════════════════
//  LOCAL STATE HANDLERS  (binding: script · target: app#<name>)
// ════════════════════════════════════════════════════════════════════════════

// Read the local UI state object (creates output/email/state/ui.json on first load).
export async function getState(): Promise<UiState> {
  return loadState()
}

// Toggle the selected campaign — the origin's email.action "campaign.open":
// re-selecting the same id clears it. This is the only stateful local action and
// it gates whether the campaign-detail expand reads run.
export async function openCampaign(input: { campaignId?: string }): Promise<{ ok: true; selectedCampaignId: string }> {
  const s = await loadState()
  const requested = text(input?.campaignId)
  const next = s.selectedCampaignId === requested ? "" : requested
  s.selectedCampaignId = next
  await saveState(s)
  return { ok: true, selectedCampaignId: next }
}

// ── cross-plugin context (project-scoped store) ─────────────────────────────────

// Read THIS plugin's own mirrored project context (the snapshot saveState writes).
// READ-ONLY; ui.json remains the source of truth. Project root from the handshake.
export async function context(input: { root?: string } = {}) {
  return readStoreContext({ pluginId: "email", inputs: input })
}

// GENERIC cross-plugin read: given a `pluginId`, return that plugin's mirrored
// project context (e.g. read CRM's context to tailor a campaign). READ-ONLY and
// resilient — an unknown/empty target returns found:false, never throws.
export async function readPluginContext(input: { pluginId?: string; root?: string; limit?: number } = {}) {
  const pluginId = String(input?.pluginId ?? "").trim()
  if (!pluginId) {
    return { ok: false, error: 'pluginId is required (the plugin whose stored context to read, e.g. "crm").' }
  }
  return readStoreContext({ pluginId, inputs: input, limit: input?.limit })
}

// ════════════════════════════════════════════════════════════════════════════
//  COMPOSE / SUMMARY HANDLERS  (pure transforms of fetched 10x JSON)
// ════════════════════════════════════════════════════════════════════════════

export type CampaignRow = {
  campaignId: string
  status: string
  goalType: string
  readiness: string
  enabledRules: string
  updatedAt: string
}

// Port campaignRows(): normalize GET /campaigns → table rows, tolerating
// campaigns/items/data envelopes and emailRuleCount/enabledRuleCount aliases.
function buildCampaignRows(campaignsData: unknown): CampaignRow[] {
  return dataArray(unwrap(campaignsData), ["campaigns", "items", "data"])
    .map((campaign) => {
      const ruleCount = text(campaign.emailRuleCount ?? campaign.enabledRuleCount ?? "")
      return {
        campaignId: text(campaign.campaignId),
        status: text(campaign.status, "DRAFT"),
        goalType: text(campaign.goalType, "PRODUCT_SALE"),
        readiness: Number(ruleCount || 0) > 0 ? "READY" : "SETUP NEEDED",
        enabledRules: ruleCount || "-",
        updatedAt: text(campaign.updatedAt ?? campaign.updated_at ?? ""),
      }
    })
    .filter((campaign) => campaign.campaignId)
}

export async function composeCampaignRows(input: { campaignsData?: unknown }): Promise<{ rows: CampaignRow[] }> {
  return { rows: buildCampaignRows(input?.campaignsData) }
}

// Port the stats reducer behind the "email-campaign-summary" block.
function buildOverview(campaignsData: unknown) {
  const rows = buildCampaignRows(campaignsData)
  return {
    active: rows.filter((row) => row.status === "ACTIVE").length,
    needsAttention: rows.filter((row) => row.readiness !== "READY").length,
    emailReady: rows.filter((row) => row.readiness === "READY").length,
    rulesEnabled: rows.reduce((sum, row) => sum + (Number(row.enabledRules) || 0), 0),
  }
}

export async function composeOverview(input: { campaignsData?: unknown }) {
  return buildOverview(input?.campaignsData)
}

// Account-view summary binding (like crm.summary / marketing.summary).
export async function summary(input: { campaignsData?: unknown }) {
  return buildOverview(input?.campaignsData)
}

export type SenderRow = { senderId: string; fromEmail: string; status: string; purposes: string; enabled: boolean }

// Port senderRows().
export async function composeSenderRows(input: { sendersData?: unknown }): Promise<{ rows: SenderRow[] }> {
  const rows = dataArray(unwrap(input?.sendersData), ["senders", "senderProfiles", "items", "data"])
    .map((sender) => ({
      senderId: text(sender.senderId),
      fromEmail: text(sender.fromEmail ?? `${text(sender.localPart)}@${text(sender.domain)}`),
      status: text(sender.status ?? (sender.enabled === false ? "DISABLED" : "UNKNOWN")),
      purposes: asArray(sender.purposes).map((purpose) => text(purpose)).filter(Boolean).join(", "),
      enabled: sender.enabled !== false,
    }))
    .filter((sender) => sender.senderId)
  return { rows }
}

export type TemplateRow = { templateId: string; name: string; subject: string; updatedAt: string }

// Port templateRows().
export async function composeTemplateRows(input: { templatesData?: unknown }): Promise<{ rows: TemplateRow[] }> {
  const rows = dataArray(unwrap(input?.templatesData), ["templates", "items", "data"])
    .map((template) => ({
      templateId: text(template.templateId),
      name: text(template.name, text(template.templateId, "Template")),
      subject: text(template.subject ?? ""),
      updatedAt: text(template.updatedAt ?? template.updated_at ?? ""),
    }))
    .filter((template) => template.templateId)
  return { rows }
}

export type DomainRow = { domain: string; status: string; mailFromDomain: string; requiredDnsRecords: number }

// Port domainRows() + identityRow(): fold the domain list + per-domain identity
// results into rows for the Domain Identity table and the select options.
// `identityResults` is an array of the per-domain email-identity payloads
// (envelopes or bare), aligned to the domain list order; each may carry its
// domain to match robustly.
export async function composeDomainHealthRows(input: {
  domainsData?: unknown
  identityResults?: unknown
}): Promise<{ rows: DomainRow[] }> {
  const domains = dataArray(unwrap(input?.domainsData), ["domains", "items", "data"])
    .map((domain) => text(domain.domain ?? domain.name ?? domain.id))
    .filter(Boolean)
  const identityList = asArray(input?.identityResults).map((entry) => unwrap(entry))

  const identityFor = (domain: string, index: number): Record<string, unknown> => {
    // Prefer an explicit domain match; fall back to positional alignment.
    const matched = identityList.find((entry) => {
      const identity = asRecord(asRecord(entry).identity ?? entry)
      return text(identity.domain) === domain
    })
    const chosen = matched ?? identityList[index]
    return asRecord(asRecord(chosen).identity ?? chosen)
  }

  const rows = domains.map((domain, index) => {
    const identity = identityFor(domain, index)
    return {
      domain,
      status: text(identity.status, "UNKNOWN"),
      mailFromDomain: text(identity.mailFromDomain ?? ""),
      requiredDnsRecords: asArray(identity.requiredDnsRecords).length,
    }
  })
  return { rows }
}

export type RuleRow = {
  ruleId: string
  trigger: string
  templateId: string
  senderId: string
  enabled: boolean
  version: string
}

// Port ruleRows().
export async function composeRuleRows(input: { rulesData?: unknown }): Promise<{ rows: RuleRow[] }> {
  const rows = dataArray(unwrap(input?.rulesData), ["rules", "items", "data"])
    .map((rule) => ({
      ruleId: text(rule.ruleId),
      trigger: text(rule.trigger),
      templateId: text(rule.templateId),
      senderId: text(rule.senderId),
      enabled: rule.enabled !== false,
      version: text(rule.version ?? rule.expectedVersion ?? ""),
    }))
    .filter((rule) => rule.ruleId)
  return { rows }
}

// Port the campaign health/funnel detail: merge GET /campaigns/:id/health +
// GET /analytics?funnel=true&campaignId=:id into the Campaign Health block.
export async function composeCampaignHealth(input: {
  healthData?: unknown
  funnelData?: unknown
  campaignId?: string
}): Promise<{ health: string; clicks: string; conversions: string }> {
  const campaignId = text(input?.campaignId)
  const health = asRecord(unwrap(input?.healthData))
  const funnelRow =
    dataArray(unwrap(input?.funnelData), ["funnel", "items", "data"]).find((row) => text(row.campaignId) === campaignId) ??
    {}
  return {
    health: text(health.overallStatus, "UNKNOWN"),
    clicks: text(funnelRow.clicks ?? health.clickCount ?? 0),
    conversions: text(funnelRow.conversions ?? health.conversionCount ?? 0),
  }
}

export type DeliveryItem = { id: string; title: string; status: string; timestamp: string; description: string }

// Port campaignDeliveryItems(): correlate GET /email/messages?limit=25 with
// GET /email/events?limit=100, attribute messages to the campaign by campaignId
// or via event messageIds, and emit a delivery timeline. `empty` lets the view
// show the "attributed delivery unavailable" notice.
export async function composeDeliveryTimeline(input: {
  messagesData?: unknown
  eventsData?: unknown
  campaignId?: string
}): Promise<{ items: DeliveryItem[]; empty: boolean }> {
  const campaignId = text(input?.campaignId)
  const eventRows = dataArray(unwrap(input?.eventsData), ["events", "items", "data"])
  const campaignEventMessageIds = new Set(
    eventRows
      .filter((event) => text(event.campaignId) === campaignId)
      .map((event) => text(event.messageId))
      .filter(Boolean),
  )
  const attributed = dataArray(unwrap(input?.messagesData), ["messages", "items", "data"]).filter(
    (message) => text(message.campaignId) === campaignId || campaignEventMessageIds.has(text(message.messageId)),
  )
  const attributedMessageIds = new Set(attributed.map((message) => text(message.messageId)).filter(Boolean))
  const items = attributed.map((message) => ({
    id: text(message.messageId),
    title: `${campaignId} -> ${text(message.recipient)}`,
    status: text(message.status, "UNKNOWN"),
    timestamp: text(message.createdAt ?? message.updatedAt ?? ""),
    description: eventRows
      .filter((event) => attributedMessageIds.has(text(event.messageId)))
      .filter((event) => text(event.messageId) === text(message.messageId))
      .map((event) => `${text(event.type)} ${text(event.createdAt)}`)
      .join(" | "),
  }))
  return { items, empty: items.length === 0 }
}

// ════════════════════════════════════════════════════════════════════════════
//  CONFIRMED-GATE VALIDATORS  (run FIRST; runtime calls http write only on ok)
// ════════════════════════════════════════════════════════════════════════════

// Port requireConfirmed: a gate must pass before any 10x write tool is called.
function requireConfirmed(confirmed: unknown): { ok: false; error: "confirmation_required"; actionRequired: string } | undefined {
  if (confirmed === true) return undefined
  return {
    ok: false,
    error: "confirmation_required",
    actionRequired: "Set confirmed: true only after the user approves the live 10x write payload.",
  }
}

// gateCampaignCreate → body for POST /campaigns.
export async function gateCampaignCreate(input: Record<string, unknown>) {
  const blocked = requireConfirmed(input?.confirmed)
  if (blocked) return blocked
  const body = cleanRecord({
    campaignId: text(input.campaignId),
    goalType: text(input.goalType, "PRODUCT_SALE"),
    status: text(input.status, "DRAFT"),
    trackingPreset: optionalText(input.trackingPreset),
    conversionEventType: optionalText(input.conversionEventType),
    primarySlug: optionalText(input.primarySlug),
    primaryLink: optionalText(input.primaryLink),
  })
  return { ok: true as const, body }
}

// The campaign lifecycle statuses the control plane accepts. POST /campaigns is an
// UPSERT keyed by campaignId (the origin's campaign form submitted status through
// it), so a status change re-POSTs the same route — there is no separate update
// route. "Launch" = ACTIVE (its enabled email-rules start firing); PAUSED halts
// firing; COMPLETED closes the campaign; DRAFT returns it to setup.
const campaignStatuses = new Set(["DRAFT", "ACTIVE", "PAUSED", "COMPLETED"])

// gateCampaignStatus → body for POST /campaigns (the upsert) to change a campaign's
// lifecycle status. Confirmed-gated like every external write. `goalType` is carried
// through so the upsert never clears the campaign's goal when only status changes.
export async function gateCampaignStatus(input: Record<string, unknown>) {
  const blocked = requireConfirmed(input?.confirmed)
  if (blocked) return blocked
  const campaignId = text(input.campaignId)
  if (!campaignId) return { ok: false as const, error: "campaign_id_required" }
  const status = text(input.status).toUpperCase()
  if (!campaignStatuses.has(status)) return { ok: false as const, error: "invalid_status" }
  const body = cleanRecord({
    campaignId,
    goalType: optionalText(input.goalType),
    status,
  })
  return { ok: true as const, body }
}

// gateStructureUpsert → { campaignId, body:{ pageSlug, accessMode, schema } } for
// PUT /site-structure/campaigns/:campaignId.
export async function gateStructureUpsert(input: Record<string, unknown>) {
  const blocked = requireConfirmed(input?.confirmed)
  if (blocked) return blocked
  const body = cleanRecord({
    pageSlug: text(input.pageSlug),
    accessMode: text(input.accessMode, "FREE_WITH_LOGIN"),
    schema: parseJsonObject(input.schemaJson, { modules: [] }),
  })
  return { ok: true as const, campaignId: text(input.campaignId), body }
}

// gateDomainReconcile → { domain } for POST /v2/account/domains/:domain/email-identity/reconcile (empty body).
export async function gateDomainReconcile(input: Record<string, unknown>) {
  const blocked = requireConfirmed(input?.confirmed)
  if (blocked) return blocked
  return { ok: true as const, domain: text(input.domain) }
}

// Port rulePayload() + requireConfirmed, shared by rule create + update.
// Enforces the LEAD_CAPTURED_DELAYED 15..43200 delayMinutes range.
export async function gateRuleWrite(input: Record<string, unknown>) {
  const blocked = requireConfirmed(input?.confirmed)
  if (blocked) return blocked
  const trigger = text(input.trigger)
  const delayMinutes = numberValue(input.delayMinutes)
  if (trigger === "LEAD_CAPTURED_DELAYED" && (!delayMinutes || delayMinutes < 15 || delayMinutes > 43_200)) {
    return { ok: false as const, error: "delay_minutes_out_of_range" }
  }
  const body = cleanRecord({
    trigger,
    delayMinutes: trigger === "LEAD_CAPTURED_DELAYED" ? delayMinutes : undefined,
    templateId: text(input.templateId),
    senderId: text(input.senderId),
    variableMappings: parseJsonObject(input.variableMappingsJson),
    expectedVersion: numberValue(input.expectedVersion),
    enabled: booleanValue(input.enabled),
  })
  return { ok: true as const, campaignId: text(input.campaignId), ruleId: optionalText(input.ruleId), body }
}

// gateRuleDelete → { campaignId, ruleId } for DELETE …/email-rules/:ruleId.
export async function gateRuleDelete(input: Record<string, unknown>) {
  const blocked = requireConfirmed(input?.confirmed)
  if (blocked) return blocked
  return { ok: true as const, campaignId: text(input.campaignId), ruleId: text(input.ruleId) }
}

// Port senderUpsert guard: confirmed-gate + allowedSenderLocalParts allow-set.
export async function gateSenderUpsert(input: Record<string, unknown>) {
  const blocked = requireConfirmed(input?.confirmed)
  if (blocked) return blocked
  const localPart = text(input.localPart)
  if (!allowedSenderLocalParts.has(localPart)) return { ok: false as const, error: "sender_local_part_not_allowed" }
  const body = cleanRecord({
    senderId: text(input.senderId),
    domain: text(input.domain),
    localPart,
    displayName: optionalText(input.displayName),
    replyTo: optionalText(input.replyTo),
    purposes: parseJsonArray(input.purposesJson),
    enabled: booleanValue(input.enabled),
  })
  return { ok: true as const, senderId: text(input.senderId), body }
}

// Port templatePayload() + requireConfirmed, shared by template create + update.
export async function gateTemplateWrite(input: Record<string, unknown>) {
  const blocked = requireConfirmed(input?.confirmed)
  if (blocked) return blocked
  const body = cleanRecord({
    templateId: text(input.templateId),
    name: text(input.name),
    subject: text(input.subject),
    html: text(input.html),
    text: text(input.text),
  })
  return { ok: true as const, templateId: text(input.templateId), body }
}
