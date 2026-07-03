---
name: shopify.admin_graphql
whenToUse: When you need to read or mutate Shopify data beyond the dashboard - run any Shopify Admin API GraphQL query/mutation against the user's ACTIVE connected store.
binding: script
target: app#adminGraphql
inputs: [query:string:required, variables:string, confirmed:boolean, dryRun:boolean]
returns: json
---

Run a Shopify Admin API GraphQL operation against the active store.

1. The store domain plus Shopify app Client ID/Secret come from the ACTIVE saved credential, injected by the host as `__credentials`; never ask the model or user to paste an access token into the tool call.
2. Pass a GraphQL `query`, and optional `variables` as a JSON object string, for example `{"first":10}`.
3. Queries run directly. Mutations require `confirmed:true`, unless `dryRun:true` is set.
4. Do not set `confirmed:true` until the user approves the exact mutation and variables.
5. Respect the connected app's scopes; a query needing a scope the token lacks returns a Shopify access error.
