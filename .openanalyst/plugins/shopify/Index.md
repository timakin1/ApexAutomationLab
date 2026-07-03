# OA-04 Shopify

System plugin id: OA-04
Plugin id: shopify
Plugin app: OA-Shopify

OA-04 Shopify is the active project's Shopify store workspace. It connects to a
provider-specific Shopify store credential, reads products, orders, customers,
inventory, profile data, and campaign evidence, then normalizes that data into
`output/shopify` state for the Account view, Products view, Dashboard canvas, and AI
workflows.

## Engine Priority

- Read this `Index.md` first when the Shopify plugin app is opened or when the
  user asks for Shopify work.
- Treat capital-start Markdown files such as `Index.md`, `README.md`,
  `Skills/*.md`, `Tools/*.md`, and `Agents/*.md` as priority instructions.
  `.md`, `.Md`, and `.MD` are equivalent.
- Skills are reusable workflows. Tools files are tool metadata and routing
  declarations. Do not invent tool names from prose.
- Only call real tools that are visible in the active runtime schema/session.
  If a tool is not visible, report that it is unavailable and use file context
  or safe planning instead.

## Session And Project Scope

- A chat session can open Shopify alone or alongside other right-panel plugin
  apps. That opened app set is session-scoped priority context.
- Switching chat sessions can switch the active plugin-app container. Do not use
  stale right-panel apps from another session.
- All Shopify reads, writes, scripts, generated reports, cache files, memories,
  and learnings must stay under the active project's folders and stores.
- The active project owns one Product Suite handle. Shopify inherits that
  project-bound handle only for project context and cross-plugin workflows. The
  Product Suite handle is not a Shopify account and cannot replace Shopify
  provider credentials.

## Data Planes

- Provider runtime/API: the saved Shopify store credential and real Shopify Admin
  API tools, including `shopify.sync`, `shopify.admin_graphql`,
  `shopify.admin_rest`, `shopify.admin_request`, and `shopify.search_products`.
- Plugin cache: `output/shopify/state/shopify.json`, created on demand by `Scripts/app.ts`.
- File-driven context: `README.md`, `Skills/`, `Tools/`, `Agents/`,
  `Templates/`, `Scripts/app.ts`, `Scripts/shopify-data.ts`, and
  `Scripts/shopify-auth.ts`.
- UI surfaces: Account, Products, and Dashboard canvas. The Shopify dashboard is
  composed by `shopify.compose_resolve` and `shopify.compose_dashboard`.

## Provider Action Rules

- Reads may run when the Shopify credential is connected and the needed tool is
  visible.
- Catalog reads should use `shopify.sync` or `shopify.search_products` so the
  engine pages through Shopify Admin data and caches the result. Do not use
  one-page REST calls for Products or Dashboard data unless the user asks for a
  specific raw endpoint.
- Writes are confirmation-gated. Show the exact mutation/request and variables,
  wait for explicit user approval, then pass `confirmed:true` only to the real
  Shopify tool that supports the write.
- Never report that a Shopify write, sync, or product change succeeded unless
  the actual provider/runtime tool returned success.
- If the domain, Client ID, Client Secret, token, or Admin API scopes are wrong,
  fail clearly and tell the user to reconnect/update Shopify credentials.
- Use `shopify.connection_status` before connection-sensitive work. If not
  connected, direct the user to the Shopify Account tab for `.myshopify.com`
  domain, Client ID, and Client Secret setup.

## Reusable Workflows

- Use `Skills/connect-shopify.md` for credential checks and safe readiness
  summaries.
- Use `Skills/shopify-sync.md` for dashboard refresh, provider reads, snapshot
  recompute, and dashboard composition.
- Use `Skills/shopify-full-catalog-product-search.md` for product lookup beyond
  the cached dashboard slice.
- Use `Skills/shopify-update-dry-run.md` before any catalog mutation.
- For repeated multi-step Shopify work, prefer a reusable script or skill update
  inside `.openanalyst/plugins/shopify`, keep produced files in `output/shopify`,
  then record the path in project memory/learnings.
