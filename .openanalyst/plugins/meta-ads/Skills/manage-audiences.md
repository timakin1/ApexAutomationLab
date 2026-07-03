---
id: manage-audiences
name: Manage Audiences
whenToUse: When the user wants to create a website (retargeting) custom audience, build a lookalike, rename, delete, or track audiences, or design an audience/funnel strategy.
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Operate the configured Meta ad account's audiences.

1. `meta_ads.list_audiences` to see existing custom/lookalike/saved audiences and resolve a source id.

Actions:
- **Website retargeting (custom)** → `meta_ads.create_website_audience` (pixel traffic; pick a pixel via `meta_ads.list_pixels`, set retentionDays 1–180, optional urlContains to scope to a path like "/checkout").
- **Build lookalike** → `meta_ads.create_lookalike` (from a sourceAudienceId; country ISO; ratio 0.01–0.20 = 1%–20%). Smaller ratio = closer match, larger = more reach.
- **Track** → `meta_ads.get_audience` for full detail (size bounds, retention, delivery + operation status, timestamps).
- **Rename** → `meta_ads.update_audience`. **Delete** → `meta_ads.delete_audience` (irreversible).

Note: customer-list audiences (hashed emails/phones) and engagement audiences (page/video/IG) aren't wired yet; website + lookalike are fully functional today. Playbook — *retargeting + lookalike funnel*: create a website audience of recent visitors (and a "/checkout" variant), then build 1% (tight) and 5–10% (scale) lookalikes off purchasers for the user's country, and hand off to ad-set creation.
