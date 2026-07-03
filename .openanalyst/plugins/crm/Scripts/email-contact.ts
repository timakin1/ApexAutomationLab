// crm.email_contact — record an OUTREACH activity on a CRM person and return a
// composed draft, WITHOUT sending. Sending belongs to the EMAIL plugin; this
// script is the CRM-side log + compose step of the cross-functional outreach
// flow (see skills/cross-functional-outreach.md).
//
// ADDITIVE: it reuses the existing crm-store (loadStore/saveStore/activeProject/
// getObject/ridFor/computeTitle) — it does NOT rewrite the store. It appends a
// "email.sent" entry to the active project's timeline (the same timeline the
// record detail surfaces) so prior outreach is visible and de-dupable.

import {
  loadStore,
  saveStore,
  activeProject,
  getObject,
  ridFor,
  computeTitle,
  type CrmRecord,
} from "./crm-store.ts"

function asString(v: unknown): string {
  return v === undefined || v === null ? "" : String(v)
}

export default async function run(i: {
  contactId?: string
  id?: string
  subject?: string
  body?: string
  templateId?: string
  campaignId?: string
  senderId?: string
} = {}) {
  const id = asString(i.contactId ?? i.id)
  if (!id) return { ok: false, error: "contactId is required." }

  const store = await loadStore()
  const project = activeProject(store)
  const person = getObject(project, "person")
  if (!person) return { ok: false, error: "No person object in the active CRM project." }

  // Locate the contact — prefer the person bucket, fall back to any object so a
  // company/opportunity contact id still resolves.
  let bucketKey = "person"
  let record: CrmRecord | undefined = (project.records.person ?? []).find((r) => r.id === id)
  if (!record) {
    for (const o of project.objects) {
      const found = (project.records[o.key] ?? []).find((r) => r.id === id)
      if (found) {
        record = found
        bucketKey = o.key
        break
      }
    }
  }
  if (!record) return { ok: false, error: `No CRM record "${id}". Add the contact first (crm.add_record).` }

  const object = getObject(project, bucketKey)!
  const name = computeTitle(record, object)
  const email = asString(record.email)
  // The compose step: a draft the EMAIL plugin can deliver. We DO NOT send.
  const subject = asString(i.subject) || `Reaching out${name ? ` — ${name}` : ""}`
  const body =
    asString(i.body) ||
    `Hi ${name || "there"},\n\n<personalize this outreach — reference the project context from crm.understand_project>\n\nBest,\n`
  const draft = {
    to: email || null,
    contactId: id,
    contactName: name,
    subject,
    body,
    ...(i.templateId ? { templateId: asString(i.templateId) } : {}),
    ...(i.campaignId ? { campaignId: asString(i.campaignId) } : {}),
    ...(i.senderId ? { senderId: asString(i.senderId) } : {}),
  }

  // Log the outreach on the active project's timeline (same shape crm-store uses).
  const detail = [
    i.campaignId ? `campaign ${asString(i.campaignId)}` : "",
    i.templateId ? `template ${asString(i.templateId)}` : "",
    subject ? `"${subject}"` : "",
  ]
    .filter(Boolean)
    .join(" · ")
  project.timeline.unshift({
    id: ridFor("t"),
    object: bucketKey,
    recordId: id,
    kind: "email.sent",
    title: `Emailed ${name || id}${detail ? ` — ${detail}` : ""}`,
    at: Date.now(),
  })
  if (project.timeline.length > 500) project.timeline.length = 500
  await saveStore(store)

  return {
    ok: true,
    logged: true,
    contactId: id,
    contactName: name,
    hasEmail: Boolean(email),
    draft,
    nextStep: email
      ? "Hand `draft` to the Email plugin through whatever Email tools are visible in this session. CRM does not send."
      : "This contact has no email. Set one with a visible CRM write tool, then re-run.",
  }
}
