---
name: dashboard-design
description: How to design OA-01 Dashboard Canvas artifacts and local Apps.
whenToUse: When the user asks to build, design, or visualize a dashboard, report, KPI view, chart, table, funnel, full HTML page, Markdown note, simple site, or local HTML/CSS/JS app in Dashboard.
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

# Designing in OA-01 Dashboard

Dashboard has two sections:

- Canvas: publishable artifacts/sites such as HTML pages, reports, Markdown notes, charts, and dashboards.
- Apps: local-only simple HTML/CSS/JS utilities saved under `output/dashboard/apps/<app-slug>/`. Apps do not publish.

## How to build

1. For Canvas visual pages, author one complete, self-contained HTML document with inline CSS and JS. Tailwind via CDN is fine if needed.
2. Save Canvas artifacts/sites to the Dashboard Canvas path so they render with preview, annotation, export, and publish controls.
3. For Apps, create or update `output/dashboard/apps/<app-slug>/index.html` plus optional `style.css`, `script.js`, JSON, and assets. Keep Apps local-only and simple.
4. To modify existing work: read the current source first, edit it, then write back the full updated document.

## Guidance

- Populate with the user's real data when available; otherwise generate clearly realistic sample data and say so.
- Charts: prefer inline SVG or a small inline `<canvas>` script, and keep the document self-contained.
- Design with the component IDs as a vocabulary, but emit concrete HTML or Markdown for the Canvas.
- Keep it responsive and legible; the output fills the dashboard area.
- Never add a publish button or publishing flow to Dashboard Apps.
- Never expose internal tool names in the final user message. Say that the Dashboard or Canvas was updated.
