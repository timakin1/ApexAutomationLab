---
id: generate-and-launch
name: Generate Creative & Launch
whenToUse: When the user wants AI to make ad creative and launch an ad or full campaign with it, for example "create an ad for my summer sale with a generated image" or "spin up a prospecting campaign with 3 creatives".
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Run the whole brief-to-live-ad chain on the user's behalf using only visible runtime tools and verified plugin files. The user can also do each step by hand in the Meta app.

## The Chain

1. Create or obtain the creative image:
   - Preferred cross-plugin route: use the Generative Studio engine-backed Jobs API flow when that plugin app/workflow is available in the active project. Read `generative/Index.md` for constraints, prepare an ad-safe image brief with `studio: "image"`, `mode: "text-to-image"`, prompt, and params such as `aspect_ratio: "1.91:1"` for feed link ads or `"1:1"` for square. The Generative Studio runtime adapter owns submit/poll, output storage, preview, and inline chat media rendering.
   - If no Generative Studio runtime/workflow is available, ask the user for a public HTTPS image URL or tell them to generate one in the UI.
2. Get a public image URL that Meta's servers can fetch:
   - Use a generated returned URL only when it is a public HTTPS URL.
   - If the generated media is not public, hand off to OA-07 10X Publish only when a real publish/upload path is visible, or ask the user for a public HTTPS image URL. Meta Ads does not own Product Suite page or asset publication.
3. Make sure there is somewhere to put the ad:
   - Need a campaign? Use visible `meta_ads.create_campaign` with the objective from the brief, paused.
   - Need an ad set? Use visible `meta_ads.create_adset` with campaignId, account-currency budget units, countries, paused. For better targeting, build or choose an audience first with visible audience tools.
4. Create the ad with visible `meta_ads.create_ad` using `adsetId`, `pageId` from `meta_ads.list_pages`, the public `imageUrl`, plus `message`, `headline`, `description`, `link`, and `callToAction`. It starts paused.

## Rules

- Everything starts paused. Never activate spend without the user confirming budget, audience, and creative.
- Generate one image unless the user asks for variants. For A/B, generate variants and create one ad per creative in the same ad set.
- Resolve real ids with visible Meta Ads tools such as `meta_ads.list_campaigns`, `meta_ads.list_adsets`, and `meta_ads.list_pages`. Never invent them.
- Product Suite never selects or replaces the Meta ad account. Use only public creative URLs returned by visible tools or provided by the user.
- Do not invent Product Suite MCP tool names, Generative Studio helper names, or hard-coded `handle.*` tools from Meta Ads.
- Do not use Product Suite handle MCP tools for image/video generation. Product Suite is only for publishing/hosting when a real upload path is available.
- Report the chain back: creative URLs, campaign/ad set/ad ids, and what is still paused awaiting go-live.
- If a cross-plugin tool is unavailable in this context, say so and fall back to the manual UI step: paste a public image URL in New ad.

## Best Of Both Worlds

The Meta app's New ad builder can accept a generated or pasted image URL. The user can hand off entirely to you, drive it themselves, or mix.
