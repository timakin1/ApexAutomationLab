---
id: campaign-launch-workflow
name: Campaign Launch Workflow
whenToUse: When the user is turning a campaign brief into a launch-ready cross-channel checklist — product/offer/landing-page/UTM coordination, asset list, channel handoff, QA gates, go/no-go decision.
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

Default agent: `shopify-campaign-operations-agent`.

Produce a launch handoff package for the operator who will publish, schedule, or activate the campaign.

## Required inputs

- Campaign objective, launch window, budget, owner, target audience
- Promoted Shopify products, collections, inventory state, offer / discount logic
- Landing page URL or handle, campaign copy, required creative, asset status
- UTM map or naming convention
- Any ad-platform, email, social, influencer, or launch checklist files imported into `data/imports`

## Verification flow

1. **Shopify side** — `shopify.list_products`, `shopify.get_product`, `shopify.admin_graphql` for: product availability, collection fit, pricing, inventory, discount scope, storefront destination context.
2. **External evidence** — `shopify.campaign_imports` to inventory ad-platform exports, asset approvals, UTM mappings, scheduled sends, external launch dependencies.
3. **Classify every gate** as `Shopify-verified`, `external evidence reviewed`, `planned but not verified`, or `blocked / missing proof`.
4. **Do NOT claim** that ads, pixels, ESP sends, or platform-side campaign settings are live-verified unless the user supplied explicit exported evidence or screenshots.
5. **Writes** — if a discount or draft order must be created, route through `shopify-update-dry-run` with an explicit `shopify.admin_graphql` or `shopify.admin_request` payload.

## Marketing Calendar Write-Back

After the launch plan is complete, prepare the marketing calendar entries. Do NOT call any marketing calendar tools yet — show the user a confirmation summary first.

1. **Compile the payload.** Map every channel milestone from the launch plan into calendar entries:
   - **Campaign anchor** — `marketing.schedule_campaign { title, startDate, endDate?, status?, channel, goalType?, campaignId? }` for the overall campaign. Use the launch window as `startDate`/`endDate`, and set `status` to `"planned"`. If the campaign has a corresponding email campaign (from the email plugin), pass its `campaignId`. Set `channel` to the primary launch channel.
   - **Channel entries** — `marketing.add_entry { title, startDate, endDate?, status, channel, kind? }` for each channel-specific milestone: ad launch dates, email send dates, social push dates, influencer handoff, landing page go-live, QA gates. Use descriptive titles that match the channel checklist (e.g. "Meta Ads launch — Spring Collection", "Email #1 — VIP early access"). Set `kind` to `"milestone"` for gates and `"campaign"` for channel activations. Align dates with the launch timeline so the calendar shows the full cross-channel sequence.
   - **Dependencies as entries** — add entries for any external dependency dates (asset delivery, UTM setup complete, discount code active) so they appear on the calendar as pre-launch gates.

2. **Show confirmation summary.** Display a compact summary before any calendar call:
   - "1 campaign anchor (title, date range, channel)"
   - "X channel entries (list titles + dates + channels)"
   - "Y dependency entries (list titles + dates)"
   - Then ask: _"Push the above to the marketing calendar? Reply yes to push, no to skip, or tell me what to change."_

3. **On yes** — call `marketing.schedule_campaign` for the campaign anchor, then `marketing.add_entry` for each channel and dependency entry. Report back what was created with entry IDs.
4. **On no or changes** — hold off. If the user asks for changes, revise the payload and re-show the confirmation summary before calling anything.

## Output

Use `Templates/campaign-launch-plan.md`: campaign brief, evidence inventory, product & offer readiness, offer & discount block, UTM map, required assets, channel checklist, QA gates, dependency tracker, launch blocker report, go/no-go with confidence.

## Boundaries

- Block go on any Critical / High blocker without imported evidence.
- Tag every "cannot verify live from this project" item with the missing proof needed.
- Marketing calendar write-back is gated on explicit user approval. Never call `marketing.schedule_campaign` or `marketing.add_entry` until the user confirms the summary.
