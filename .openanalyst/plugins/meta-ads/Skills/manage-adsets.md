---
id: manage-adsets
name: Manage Ad Sets
whenToUse: When the user wants to create, edit, pause/resume, duplicate, delete, or optimize Meta ad sets from chat (budgets, audiences, optimization goals).
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Operate the configured Meta ad account's ad sets end-to-end. Read before you write.

1. Ground in live data: `meta_ads.list_adsets` (optionally scoped by campaignId) + `meta_ads.list_campaigns` to resolve the parent campaign.
2. Resolve the exact ad set `id` — never guess; if ambiguous, ask.

Actions (each a tool; writes hit the live account):
- **Create** → `meta_ads.create_adset` (needs campaignId; defaults LINK_CLICKS/IMPRESSIONS, countries ["US"], starts PAUSED). Budgets in account-currency units; only valid if the campaign isn't using campaign budget optimization.
- **Edit** → `meta_ads.update_adset` (name / status / dailyBudget / bidAmount / optimizationGoal).
- **Pause/resume** → `meta_ads.set_adset_status`.
- **Duplicate** → `meta_ads.duplicate_adset` (deep copy, paused).
- **Delete** → `meta_ads.delete_adset` (irreversible; removes its ads). Prefer pausing unless told otherwise.

Playbook — *rescue learning-limited ad sets*: find ad sets stuck in learning or under-delivering; consolidate budgets or widen audiences toward the user's target CPA. Report every change (id, fields, result).
