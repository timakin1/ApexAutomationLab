---
id: meta-ads-connect
name: Meta Ad Account
provider: meta
auth: token
fields: [accessToken]
---

Meta Ads connects with a provider-specific Marketing API access token.

- The user supplies a Meta Marketing API access token with `ads_read` / `read_insights` scopes. Available ad accounts are discovered from the token.
- The token is verified with a real Marketing API call before saving, then held in the local vault. It is never echoed back, logged, or written to memory.
- When connected, fetched account profiles, campaigns, audiences, ads, images, and analytics are cached under `output/meta-ads` for reuse by the UI and AI.
- Product Suite handles are not Meta ad accounts. They are only used for project-bound public hosting when a creative workflow explicitly needs a URL.
