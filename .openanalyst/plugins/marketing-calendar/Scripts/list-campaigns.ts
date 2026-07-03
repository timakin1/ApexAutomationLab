// marketing.list_campaigns — the calendar-side index of scheduled email
// campaigns. Surfaces the local kind:"campaign" entries (each carrying the EMAIL
// plugin's campaignId) so the chat can review timing and then join each row's
// campaignId back to the email plugin for live state (email.list_campaigns /
// email.campaign_health).
//
// ADDITIVE: reuses the existing entries-store (load) — read-only, no rewrite.

import { load } from "./entries-store.ts"

export default async function run(i = {}) {
  const rows = (await load(i)).filter((e) => (e.kind ?? "campaign") === "campaign")
  return {
    ok: true,
    count: rows.length,
    campaigns: rows.map((e) => ({
      id: e.id,
      title: e.title,
      startDate: e.startDate,
      endDate: e.endDate ?? null,
      status: e.status ?? "planned",
      channel: e.channel ?? "email",
      campaignId: (e as { campaignId?: string }).campaignId ?? null,
      goalType: (e as { goalType?: string }).goalType ?? null,
    })),
    note: "Calendar-side timing index. For live campaign state join campaignId via the EMAIL plugin (email.list_campaigns / GET /v2/handles/:handle/campaigns).",
  }
}
