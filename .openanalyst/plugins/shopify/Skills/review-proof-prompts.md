---
id: review-proof-prompts
name: Review Request With Proof Prompts
whenToUse: When the user wants a Shopify post-purchase review request flow with structured proof questions, review-gating avoidance, photo/video consent, and product-specific prompts.
componentIds: [display.heading, display.status-chip, composite.result-card]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Default agent: `shopify-lifecycle-crm-agent`.

Design a compliant proof-based review request flow after the usage window. The flow must ask all eligible customers consistently and must not gate reviews based on sentiment.

## Required inputs

- Product, SKU, collection, or buyer cohort
- Usage window and review timing rule
- Review platform evidence from `data/imports` or a connected app, if execution is in scope
- Photo/video consent requirements and usage rights language
- Product-specific outcomes, buyer hesitations, before-state, and use cases

## Verification flow

1. **Connection** - check `shopify.connection_status`; if disconnected, stop and route the user to connect Shopify.
2. **Eligibility** - use Shopify orders, fulfillment status, returns/refunds when available, and customer consent fields to define who can be asked.
3. **Timing** - prefer delivered date if available; otherwise fulfillment date plus a clearly stated assumption.
4. **Prompt set** - generate questions for before-state, hesitation, use case, setup/usage moment, result, rating, photo/video upload, and permission.
5. **No gating** - never ask happy customers for public reviews while routing unhappy customers elsewhere. Support escalation can be offered after the same review invitation, not instead of it.
6. **Platform readiness** - verify review app / ESP evidence through `shopify.campaign_imports`. If absent, produce setup instructions and mark execution blocked.
7. **Write path** - route product metafields, review prompt metafields, webhooks, or draft test orders through `shopify-update-dry-run`.

## Output

Use `Templates/review-proof-prompt-plan.md`: eligibility, timing, prompt bank, consent language, platform readiness, non-gating checks, test customer path, and measurement.

## Boundaries

- Do not claim review widgets, review app automations, or public review capture are live unless verified.
- Do not create review-gated flows.
- Do not call `confirmed:true`; dry-run first, then stop for approval.
