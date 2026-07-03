// marketing.schedule_campaign — place an EMAIL campaign on the marketing calendar.
// Cross-functional handoff: the EMAIL plugin owns the campaign (campaigns/senders/
// templates/rules via email.* + GET/POST /v2/handles/:handle/campaigns); this
// calendar owns TIMING. We store the email plugin's campaignId on a kind:"campaign"
// calendar entry so the send window lives next to every other channel.
//
// ADDITIVE: reuses the existing entries-store (load/save) — does NOT rewrite it.
// campaignId/goalType ride along as extra fields on the entry (persisted as-is by
// the store's JSON write; the renderer ignores unknown keys).

import { load, save, type Entry } from "./entries-store.ts"

function asString(v: unknown): string {
  return v === undefined || v === null ? "" : String(v)
}

export default async function run(
  i: {
    title?: string
    startDate?: string
    date?: string
    endDate?: string
    status?: string
    channel?: string
    goalType?: string
    campaignId?: string
    id?: string
  } = {},
) {
  const startDate = asString(i.startDate ?? i.date)
  if (!startDate) return { ok: false, error: "startDate (yyyy-mm-dd) is required." }
  if (i.endDate && asString(i.endDate) < startDate) {
    return { ok: false, error: "endDate must be on or after startDate." }
  }
  const campaignId = asString(i.campaignId)
  const title = asString(i.title) || (campaignId ? `Campaign ${campaignId}` : "Email campaign")

  const id =
    asString(i.id) ||
    (campaignId ? `camp_${campaignId}` : `e_${Math.abs([...startDate + title].reduce((a, c) => a + c.charCodeAt(0), Math.floor(performance.now()))).toString(36)}`)

  // kind:"campaign" entry, carrying the email plugin's campaignId + goalType.
  const entry = {
    id,
    title,
    startDate,
    endDate: i.endDate ? asString(i.endDate) : undefined,
    status: asString(i.status) || "planned",
    channel: asString(i.channel) || "email",
    kind: "campaign",
    ...(campaignId ? { campaignId } : {}),
    ...(i.goalType ? { goalType: asString(i.goalType) } : {}),
  } as Entry & { campaignId?: string; goalType?: string }

  const next = (await load(i)).filter((e) => e.id !== id).concat(entry)
  await save(next, i)
  return {
    ok: true,
    entry,
    note: "Scheduled on the marketing calendar. Campaign internals (senders/templates/rules/health) stay in the EMAIL plugin — join via campaignId.",
  }
}
