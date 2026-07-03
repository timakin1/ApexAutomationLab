---
name: email.reconcile_domain
whenToUse: Write (account-scoped, NO :handle) — reconcile a domain email identity. ONLY call after email.gate_domain_reconcile returns ok:true.
binding: http
target: POST /v2/account/domains/:domain/email-identity/reconcile
inputs: [domain:string:required]
returns: json
---
Reconcile a domain's email identity (live 10x write, account-scoped, empty body).

1. GATED: run `email.gate_domain_reconcile` first. Only when `ok:true` call this with `{ domain }`.
2. No `:handle`; `:domain` fills the path. The body is empty `{}`. JWT attached automatically.
3. Returns `{ ok, status, data }`.
