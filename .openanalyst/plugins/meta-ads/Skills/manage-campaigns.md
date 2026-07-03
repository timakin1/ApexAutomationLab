---
id: manage-campaigns
name: Manage Campaigns
whenToUse: When the user wants to create, edit, pause/resume, duplicate, delete, or optimize Meta campaigns from chat (e.g. "launch a traffic campaign", "pause my worst campaign", "raise the budget on X", "duplicate the winner").
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Operate the configured Meta ad account's campaigns end-to-end. The UI and this skill share the same tools, so anything the user could click, do here.

Read first, then act:
1. `meta_ads.list_campaigns` (and `meta_ads.summary` / `meta_ads.get_campaign`) to ground decisions in live numbers before changing anything.
2. Resolve the exact campaign `id` from the list — never guess. If the user names a campaign, match it; if ambiguous, ask which one.

Actions (each is a tool; writes hit the live account immediately):
- **Create** → `meta_ads.create_campaign` (name + objective; default status PAUSED so nothing spends until the user activates). Budgets are in account-currency units.
- **Edit** → `meta_ads.update_campaign` (partial: name / objective / dailyBudget / bidStrategy / status).
- **Pause / resume** → `meta_ads.set_campaign_status`.
- **Duplicate** → `meta_ads.duplicate_campaign` (deep copy, starts paused — good for A/B variants).
- **Delete** → `meta_ads.delete_campaign` (irreversible; also removes ad sets + ads). Prefer pausing unless the user clearly wants it gone.

Playbooks:
- *Scale winners / pause losers*: rank by ROAS + spend over the window; raise budget on strong ROAS, pause those below the user's target.
- *Launch*: create the campaign (paused), then hand off to ad-set/ad creation when those tools exist.

Boundaries:
- Pull workspace/project memory for the user's target KPIs / budget caps before recommending budget changes.
- Always report what changed (id, fields, new status) and the live result; if a tool returns `not_connected`, tell the user to connect an account in Accounts.
