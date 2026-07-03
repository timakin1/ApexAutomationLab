---
name: email.compose_domain_health_rows
whenToUse: When rendering the Domain Identity table and the sender/reconcile domain select options — fold the domain list + per-domain identity reads into rows.
binding: script
target: app#composeDomainHealthRows
inputs: [domainsData:json, identityResults:json]
returns: json
---
Fold GET /v2/account/domains + the per-domain GET …/email-identity results into domain health rows (ports domainRows() + identityRow()).

1. Pass the `email.list_domains` http result as `domainsData`.
2. For each domain, call `email.domain_identity` (http) and collect the results into an array passed as `identityResults` (matched by domain, with positional fallback).
3. Runs `scripts/app.ts` export `composeDomainHealthRows`.
4. Returns `{ rows: [{ domain, status, mailFromDomain, requiredDnsRecords }] }`.
