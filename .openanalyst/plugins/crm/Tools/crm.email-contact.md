---
name: crm.email_contact
whenToUse: Legacy file-helper fallback for composing an outreach draft and logging an email activity in portable CRM state. CRM does not send.
binding: script
target: email-contact.ts
inputs: [contactId:string:required, subject:string, body:string, templateId:string, campaignId:string, senderId:string]
returns: json
---

Legacy helper. Prefer live CRM reads through `crm.view` and log runtime outreach history with `crm.command` when available.

1. Runs `Scripts/email-contact.ts` with `{ contactId, subject?, body?, templateId?, campaignId?, senderId? }`.
2. Resolves a contact in the legacy file store, composes a draft, and appends an `email.sent` timeline entry.
3. Returns `{ ok, logged, draft, hasEmail, nextStep }`.
4. Sending belongs to the Email plugin. If a contact has no email, update the runtime/file record first with a visible CRM write tool.
