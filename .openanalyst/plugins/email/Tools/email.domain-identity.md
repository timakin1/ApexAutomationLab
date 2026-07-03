---
name: email.domain_identity
whenToUse: Eager read (one per domain) — the email identity for a domain (status, mailFromDomain, requiredDnsRecords). Account-scoped, NO :handle.
binding: http
target: GET /v2/account/domains/:domain/email-identity
inputs: [domain:string:required]
returns: json
---
Read a domain's email identity (live 10x read, account-scoped).

1. `:domain` comes from the input; no `:handle`. The JWT is attached automatically.
2. Returns `{ ok, status, data }`; `data` carries `{ identity: { status, mailFromDomain, requiredDnsRecords } }`.
3. Collect the results across all domains into an array and pass it (with the domain list) to `email.compose_domain_health_rows`.
