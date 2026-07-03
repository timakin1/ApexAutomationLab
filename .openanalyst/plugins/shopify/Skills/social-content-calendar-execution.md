---
id: social-content-calendar-execution
name: Social Content Calendar Execution
whenToUse: When the user wants a social content calendar built around Shopify products, launches, seasonal pushes, and reusable message hooks.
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

Translate campaign goals or merchandising priorities into a usable content calendar — post ideas, asset needs, CTA mix. Favour product / launch alignment over generic content planning.

## Steps

1. **Context** — promotional period, dominant theme, promoted SKUs / collections, owner.
2. **Product anchors** — `shopify.list_products` + `shopify.action_matrix` to identify launches / bestsellers / restocks / overstock / clearance products to feature.
3. **Calendar slots** — by date / platform / format / hook / product / CTA / asset needed / status. Spread across formats (image / carousel / reel / story / live) and platforms.
4. **Hook bank** — 3–10 reusable angles tied to the products (problem→solution, social proof, UGC, founder note, behind-the-scenes, comparison, urgency).
5. **Asset checklist** — confirm product images, lifestyle images, video clips, copy approval, offer/discount confirmed.
6. **Reuse opportunities** — proven posts to repurpose; top performing angle.
7. **Content gaps** — missing formats, missing products, owner action.

## Marketing Calendar Write-Back

After the content calendar is complete, prepare the marketing calendar entries. Do NOT call any marketing calendar tools yet — show the user a confirmation summary first.

1. **Compile the payload.** Map every calendar slot into a calendar entry:
   - **Content slots** — `marketing.add_entry { title, startDate, endDate?, status, channel, kind? }` for each planned post. Use the date, platform, format, and hook to build the title (e.g. "IG Reel — Founder note on new launch", "Twitter/X — Product comparison thread"). Set `channel` to the platform (`"Instagram"`, `"Twitter/X"`, `"LinkedIn"`, `"TikTok"`, etc.) and `kind` to `"content"`. Set `status` to `"planned"`; if the asset is ready and copy is approved, set `"in progress"`.
   - **Anchor entry** — `marketing.schedule_campaign { title, startDate, endDate, status, channel }` for the overall content push. Use the promotional period as the date range, set `channel` to `"Social"`, and `status` to `"planned"`. This gives the content calendar a campaign-level container that the individual content slots sit inside.
   - **Asset deadlines** — if the asset checklist shows gaps, add `marketing.add_entry` entries for asset deadlines (e.g. "Lifestyle photoshoot for Spring collection", "Video reel edit deadline") with `kind` set to `"milestone"` and dates before the posting schedule.

2. **Show confirmation summary.** Display a compact summary before any calendar call:
   - "1 campaign anchor (title, date range, Social)"
   - "X content slots (list titles + dates + platform)"
   - "Y asset deadline entries (list titles + dates)"
   - Then ask: _"Push the above to the marketing calendar? Reply yes to push, no to skip, or tell me what to change."_

3. **On yes** — call `marketing.schedule_campaign` for the campaign anchor, then `marketing.add_entry` for each content slot and asset deadline entry. Report back what was created with entry IDs.
4. **On no or changes** — hold off. If the user asks for changes, revise the payload and re-show the confirmation summary before calling anything.

## Output

Use `Templates/social-content-calendar.md`. Keep it execution-ready, not aspirational.

## Boundaries

- Marketing calendar write-back is gated on explicit user approval. Never call `marketing.schedule_campaign` or `marketing.add_entry` until the user confirms the summary.
