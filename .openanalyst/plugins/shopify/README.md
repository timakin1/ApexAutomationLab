# Shopify

A file-defined default plugin for a Shopify AI dashboard. Connect one or more
Shopify stores with provider-specific Shopify app credentials and turn fetched
store data into reusable `output/shopify` state.

- **Account** - connection status plus safe store metadata for the active Shopify
  store credential.
- **Products** - a data-driven master/detail catalog (`shopify.list_products` to
  `shopify.get_product`) projected from the cached snapshot, with live lookup
  through `shopify.search_products` when the full catalog is needed.
- **Dashboard** - the canvas, composed from the component pool through
  `shopify.compose_dashboard` and `shopify.compose_resolve`.

## Architecture

- **`Scripts/app.ts`** - the plugin brain: one portable state file
  (`output/shopify/state/shopify.json`, created on demand) plus every business-logic handler as a
  named async export. It normalizes products, orders, customers, inventory,
  campaign imports, recommendations, dashboard focus, and event history into the
  project-output cache.
- **`Tools/*.md`** - thin declarations. Local logic binds `script` to
  `app#<handler>`.
- **Shopify I/O** - reads and writes go through the plugin's real Shopify Admin
  API tools (`shopify.sync`, `shopify.admin_graphql`, `shopify.admin_rest`,
  `shopify.admin_request`, `shopify.search_products`) against the active saved
  Shopify credential. Client secrets and generated Admin access tokens stay
  backend-only.

## Project Scope

This plugin is scoped to the active OpenAnalyst project and the current chat
session's opened plugin-app container. The project-bound Product Suite handle is
available for project context and cross-plugin flows, but it is not Shopify auth
and cannot replace the saved Shopify store credential.

Connection: open the Shopify Account tab and add a `.myshopify.com` domain plus
Shopify app Client ID and Client Secret. Authoring is files only. See
`docs/AUTHORING.md`.
