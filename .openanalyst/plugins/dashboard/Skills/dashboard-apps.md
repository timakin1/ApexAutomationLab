---
id: dashboard-apps
name: Dashboard Apps
whenToUse: When the user asks to create, edit, save, rename, or open a local interactive app inside OA-01 Dashboard.
componentIds: []
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep definitions and reusable scripts in `.openanalyst/plugins/dashboard`. Write produced local app files, caches, and runtime state under `output/dashboard/` or declared project-scoped stores; never put generated output in the plugin definition folder.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

# Dashboard Apps

Apps are local interactive utilities owned by OA-01 Dashboard. Use Apps when the user wants buttons, forms, controls, API-call panels, calculators, small dashboards, or workflow UIs that should remain local to the active project.

## Storage

- App folder: `output/dashboard/apps/<app-slug>/`
- Entry file: `output/dashboard/apps/<app-slug>/index.html`
- Optional files: `style.css`, `script.js`, JSON data, images, and other static assets

## Constraints

1. Use plain HTML, CSS, and JavaScript.
2. Keep API calls in browser JavaScript or reusable `Scripts/` helpers when the action is repeatable.
3. Do not create a backend, server, database, npm package, React/Vite app, or build pipeline unless a later product pass explicitly changes this rule.
4. Do not add Publish controls. Dashboard Apps are never published.
5. If the user wants a publishable page or site, create it in Canvas instead.

## Save And Rename Behavior

When saving an app, create or update the `output/dashboard/apps/<app-slug>/` folder that matches the user-facing app name after slugging it. When renaming an app, move or recreate the folder intentionally and update references. Keep each app self-contained inside its own output folder.

## Engine Behavior

Read `Index.md` first, then this skill, then the target app folder. If the target app does not exist, say that directly and create it only when the user asks.
