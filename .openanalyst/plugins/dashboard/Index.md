# OA-01 Dashboard

System plugin id: OA-01
Plugin id: dashboard
Internal role: default workspace visual surface

OA-01 Dashboard is the active project visual workspace. It has two product sections with different boundaries:

- Canvas: publishable artifacts and simple sites.
- Apps: local-only HTML/CSS/JS utilities.

## Engine Priority

Read this file first for Dashboard work, then read the smallest relevant set of capital-start Markdown files, Skills, Agents, Tools metadata, Scripts, Views, `output/dashboard/canvas`, `output/dashboard/apps`, and runtime state files. Do not invent plugin tools from prose. Only call real runtime tools that are visible in the current tool schema/session.

## Session And Project Scope

Dashboard can be opened in a right-panel app container for one chat session, while another chat session may have a different opened app set. Treat opened app ids as session-scoped priority context, not global desktop state.

Dashboard definitions, skills, agents, tools metadata, and reusable scripts live under `.openanalyst/plugins/dashboard`. Produced Canvas files, local Apps, previews, media, annotations, and runtime state live under `output/dashboard`. Never write generated output into the plugin definition folder, and never read from or write to another project's Dashboard plugin folder, output folder, or remembered right-panel app set.

Each active project is bound to one Product Suite handle when publishing is available. Dashboard Canvas may use that project-bound handle only through real visible publish capabilities. Dashboard Apps are always local-only and never publish through the handle.

## Canvas

Use Canvas when the user asks for an artifact, page, static site, preview, export, annotation, or publishable output.

Canonical storage:

- Single HTML artifact: `output/dashboard/canvas/<artifact-slug>.html`
- Multi-page site: `output/dashboard/canvas/<site-slug>/index.html`
- Site pages/assets: files inside the same `output/dashboard/canvas/<site-slug>/` folder

Canvas can hold HTML, CSS, JavaScript, images, markdown, text, CSV, PDF, and other previewable artifacts. Multi-page site navigation is shown only when the selected site folder has more than one HTML page. A single HTML page should not show page navigation.

Publishing belongs only to Canvas and only through real project-bound Product Suite publishing capabilities that are visible in the runtime. If publish tools are not available, create or edit the Canvas files and say publishing is unavailable in this session.

## Apps

Use Apps when the user asks for a local interactive utility with buttons, forms, controls, API-call panels, calculators, workflow dashboards, or small project tools that should stay local.

Canonical storage:

- App folder: `output/dashboard/apps/<app-slug>/`
- Entry file: `output/dashboard/apps/<app-slug>/index.html`
- Optional files: `style.css`, `script.js`, JSON data, images, and other static assets

Apps must be plain HTML, CSS, and JavaScript. Do not create a backend, server, database, npm package, React/Vite app, or build pipeline for Dashboard Apps unless a later product pass explicitly changes this rule. Apps are never published and must not show Publish controls.

## Skills

- `Skills/dashboard-canvas-sites.md`: Canvas artifacts, sites, routing, preview, publish boundary.
- `Skills/dashboard-apps.md`: Local interactive Apps, save/rename behavior, app folder rules.
- `Skills/dashboard-design.md`: Dashboard visual and component rules.
- `Skills/dashboard-scheduling.md`: Scheduling behavior for dashboard outputs.

## Agents

- `Agents/dashboard-builder.md`: Creates or updates Dashboard Canvas/App files.
- `Agents/dashboard-publisher.md`: Prepares publishable Canvas output without inventing publish tools.

## Tools Metadata

Tool files describe capabilities and UI bindings. They are metadata, not callable tool schemas by themselves.

- `Tools/dashboard.compose-dashboard.md`
- `Tools/dashboard.list-artifacts.md`
- `Tools/dashboard.read-artifact.md`

## Runtime Boundary

The Dashboard folder teaches the engine what Dashboard can do and where files live. Runtime calls still come from core tools, real MCP tools, or materialized OpenAnalyst runtime tools. If a required capability is absent from the visible tool schema/session, say it is unavailable instead of inventing a tool name.
