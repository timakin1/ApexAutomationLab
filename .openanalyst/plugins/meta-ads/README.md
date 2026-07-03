# Meta Ads

A file-defined default plugin for Meta Ads performance work. Connect a provider-
specific Meta Marketing API token, choose the active ad account, and cache
fetched campaigns, ad sets, ads, audiences, pixels, account profiles, images, and
analytics in `output/meta-ads` state.

- **Account** - token health, Meta owner profile, available ad accounts, and the active ad account.
- **Campaigns** - a data-driven hierarchy (`meta_ads.list_campaigns` to `meta_ads.get_campaign`) backed by real Marketing API reads.
- **Dashboard** - campaign and spend analytics composed from the same cached provider data used by the UI and AI.

Connection: a Meta Marketing API access token with the required ads scopes. This
is separate from Product Suite handles; Product Suite is used only when a
creative or publish workflow needs project-bound public hosting.

## Project Scope

This plugin is scoped to the active OpenAnalyst project and the current chat
session's opened plugin-app container. Switching sessions can switch the opened
app set. Meta Ads must use the provider-specific Meta token and selected ad
account for campaign reads and writes; the project-bound Product Suite handle is
only context or hosting support.
