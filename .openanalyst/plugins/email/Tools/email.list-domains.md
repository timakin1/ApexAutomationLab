---
name: email.list_domains
whenToUse: Eager read — the account-level domain list (account-scoped, NO :handle). Feeds composeDomainHealthRows and drives the per-domain identity fan-out.
binding: http
target: GET /v2/account/domains
inputs: []
returns: json
---
List the account's domains (live 10x read, account-scoped).

1. No `:handle` — this is account-scoped; the JWT is attached automatically.
2. Returns `{ ok, status, data }`; `data` carries `{ domains: [...] }`.
3. For each domain, call `email.domain_identity` then fold both into `email.compose_domain_health_rows`.
