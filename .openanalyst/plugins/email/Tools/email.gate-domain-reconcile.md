---
name: email.gate_domain_reconcile
whenToUse: ALWAYS run this before email.reconcile_domain. Confirmed-gate for reconciling a domain email identity.
binding: script
target: app#gateDomainReconcile
inputs: [domain:string:required, confirmed:boolean]
returns: json
---
Confirmed-gate for domain email-identity reconcile (empty POST body) — ports domainReconcile.

1. Runs `scripts/app.ts` export `gateDomainReconcile`. Returns `{ ok:false, error:"confirmation_required" }` unless `confirmed===true`.
2. On ok, returns `{ ok:true, domain }`.
3. ONLY when `ok:true`, call the http tool `email.reconcile_domain` with `{ domain }` (account-scoped, no :handle, empty body).
