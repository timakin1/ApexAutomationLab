---
id: dashboard-canvas-sites
name: Dashboard Canvas Artifacts And Sites
whenToUse: When the user asks to create, open, edit, route, preview, annotate, publish, or schedule a Dashboard Canvas artifact or multi-page HTML site.
componentIds: []
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep definitions and reusable scripts in `.openanalyst/plugins/dashboard`. Write produced Canvas files, sites, assets, caches, and runtime state under `output/dashboard/` or declared project-scoped stores; never put generated output in the plugin definition folder.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

# Dashboard Canvas

Canvas is OA-01 Dashboard's artifact and site viewer. Use Canvas when the user wants something that can be opened as an artifact, viewed as a page/site, annotated, exported, or published through the project-bound handle.

## What Canvas Can Hold

- Single HTML artifacts: `output/dashboard/canvas/<artifact-slug>.html`
- Multi-page HTML sites: `output/dashboard/canvas/<site-slug>/index.html` plus sibling pages such as `about.html`, `pricing.html`, `contact.html`
- Site assets: sibling `.css`, `.js`, JSON, images, fonts, and other static files inside the same site folder
- Markdown, text, CSV, PDF, and image artifacts for preview

## Multi-Page Site Rules

1. A site is a folder named after the site, for example `output/dashboard/canvas/customer-portal/index.html`.
2. Use `index.html` as the home page.
3. Put related pages and static assets in the same folder.
4. Use normal relative links like `<a href="about.html">About</a>`.
5. Canvas shows page navigation only when a selected site folder has more than one HTML page. A single HTML page must not show site navigation.

## Publish Boundary

Canvas artifacts and sites may be published only through the real project-bound Product Suite handle flow that is visible in the current runtime. Never invent publish tool names. If publishing helpers are not visible, create or edit the Canvas files and tell the user publishing is unavailable in this session.

## When Not To Use Canvas

Do not use Canvas for a local utility app with buttons/forms/API panels that should remain inside Dashboard. Use Dashboard Apps for that.
