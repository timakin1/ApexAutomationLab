# OA-05 Meta Ads

System plugin id: OA-05
Plugin id: meta-ads
Plugin app: Meta Ads

OA-05 Meta Ads is the active project's provider-account campaign workspace. It
connects a provider-specific Meta Marketing API token, selects the active ad
account, reads campaigns, ad sets, ads, audiences, pixels, account profiles,
images, and analytics, then keeps normalized provider data available for the UI,
dashboard, and AI workflows.

## Engine Priority

- Read this `Index.md` first when the Meta Ads plugin app is opened or when the
  user asks for Meta campaign work.
- Treat capital-start Markdown files such as `Index.md`, `README.md`,
  `Skills/*.md`, `Tools/*.md`, and `Agents/*.md` as priority instructions.
  `.md`, `.Md`, and `.MD` are equivalent.
- Skills are reusable workflows. Tools files are tool metadata and routing
  declarations. Do not invent tool names from prose.
- Only call real tools that are visible in the active runtime schema/session.
  If a tool is not visible, report that it is unavailable and use file context
  or safe planning instead.

## Session And Project Scope

- A chat session can open Meta Ads alone or alongside other right-panel plugin
  apps. That opened app set is session-scoped priority context.
- Switching chat sessions can switch the active plugin-app container. Do not use
  stale right-panel apps from another session.
- All Meta reads, writes, scripts, generated reports, cache files, memories, and
  learnings must stay under the active project's folders and stores.
- The active project owns one Product Suite handle. Meta Ads inherits that
  project-bound handle only for project context, public creative hosting, or
  cross-plugin publish flows. The Product Suite handle is not a Meta ad account
  and cannot replace the Meta Marketing API token.

## Data Planes

- Provider runtime/API: the plugin's Meta Marketing API token and selected ad
  account.
- Plugin cache: campaigns, ad sets, ads, audiences, pixels, account profiles,
  images, spend/ROAS/CPA analytics, and dashboard summaries normalized through
  `Scripts/app.ts`.
- File-driven context: `README.md`, `Skills/`, `Tools/`, `Agents/`,
  `Scripts/app.ts`, `Schedule/refresh.md`, and the Account/Campaign/Dashboard
  view definitions.
- UI surfaces: Account, Campaigns, Audiences, Ads, and Dashboard canvas. The
  dashboard is composed with `meta_ads.compose_dashboard`.

## Provider Action Rules

- Reads may run when the Meta credential and selected ad account are available
  and the needed tool is visible.
- Spend-affecting writes are confirmation-gated. This includes create, update,
  duplicate, delete, and status-change actions for campaigns, ad sets, ads, and
  audiences.
- Never activate spend, change budget, launch creative, or delete Meta assets
  without explicit user confirmation of creative, audience, budget, and target
  account.
- Never report that a Meta write, launch, or sync succeeded unless the actual
  provider/runtime tool returned success.

## Reusable Workflows

- Use `Skills/connect-account.md` for token and ad-account readiness.
- Use `Skills/campaign-dashboard.md` for campaign summaries and dashboard work.
- Use `Skills/manage-campaigns.md`, `Skills/manage-adsets.md`,
  `Skills/manage-ads.md`, and `Skills/manage-audiences.md` for entity-specific
  actions.
- Use `Skills/generate-and-launch.md` only after creative assets and launch
  confirmation are available.
- For repeated multi-step Meta work, prefer a reusable script or skill update
  inside `.openanalyst/plugins/meta-ads`, keep produced files in `output/meta-ads`,
  then record the path in project memory/learnings.
