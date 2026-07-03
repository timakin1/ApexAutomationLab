---
id: manage-ads
name: Manage Ads
whenToUse: When the user wants to create a new ad, pause/resume, rename, duplicate, delete, or change spend on ads, or asks to turn off losers / scale a winning creative.
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Operate the configured Meta ad account's ads (creatives). Read before you write.

1. `meta_ads.list_ads` (optionally scoped by adsetId) to ground decisions; resolve the exact ad `id`.

Actions:
- **Create (image ad)** → `meta_ads.create_ad`. Gather: `adsetId` (meta_ads.list_adsets), `pageId` (meta_ads.list_pages), an image (public `imageUrl` or `imageHash` from meta_ads.list_ad_images), `message`/`headline`/`description`, the destination `link`, and a `callToAction`. Builds the creative + the ad, paused.
- **Pause/resume** → `meta_ads.set_ad_status`. **Rename** → `meta_ads.update_ad`. **Duplicate** → `meta_ads.duplicate_ad` (paused).
- **Change spend** → ads draw budget from their ad set; set it with `meta_ads.update_adset` (dailyBudget).
- **Delete** → `meta_ads.delete_ad` (irreversible; prefer pausing).

Note: only single-image link ads are creatable today (video/carousel pending). Playbooks — *launch*: create campaign → ad set → ad in sequence; *kill losers*: pause ads below the user's ROAS/CTR target and duplicate the top creative to scale.
