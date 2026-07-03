---
id: build-deck
name: Build and edit a presentation
whenToUse: When the user asks to create, draft, edit, reorder, preview, or export a presentation / slide deck / pitch deck — "make a 6-slide investor deck", "add a slide on traction", "tighten slide 3 to 3 bullets", "preview the deck", "export it as HTML". On-demand only.
componentIds: [display.heading, display.kpi-stat, composite.result-card, display.empty-state]
memoryScopes: [workspace, project]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

Build presentations entirely with the local `deck.*` tools (the cohesive `scripts/app.ts`
brain over `output/presentations/state/decks.json`). A presentation is just DATA — a deck of slides. There is NO
sidecar runtime and NO external auth: YOU author the slide content directly, and the deck
renders as a live HTML artifact on the canvas.

DRAFT A NEW DECK (the fast path):
1. Clarify the goal, audience, and rough length. Pick a theme (default|midnight|minimal|
   vibrant|mono).
2. Draft REAL content — never placeholders. Then materialize the whole deck in ONE call with
   `deck.build_from_outline { title, theme, audience, outline:[ { layout, title, bullets, notes } ] }`.
   Use layouts deliberately: `title` for the cover, `section` for dividers, `bullets` for
   content, `quote` for a punchy line, `two-column`/`image` where it helps. Keep bullets tight
   (3–5 per slide); put detail in `notes` (speaker notes), not on the slide.
3. Preview with `deck.compose_canvas { intent }` (renders the deck as the canvas artifact).

EDIT AN EXISTING DECK:
- Inspect with `deck.get_deck` (active deck by default). Slides carry stable ids.
- `deck.add_slide` (optional 1-based `position` to insert), `deck.update_slide` (only the
  fields you pass change), `deck.delete_slide`, `deck.reorder_slides { order:[ids] }`.
- `deck.update_deck` to change title/theme/audience. `deck.set_active` to switch decks;
  `deck.list_decks` to see them all.

EXPORT:
- `deck.export { format:"html" }` returns a standalone, self-contained slide document;
  `format:"markdown"` returns an outline. Hand the returned `data` to the user / write it to a
  file if they ask to save it.

RULES:
- Author real, audience-appropriate content; respect the requested slide count.
- One idea per slide; lead each slide with a clear title; keep bullets short.
- All state is local (`output/presentations/state/decks.json`) — no tokens, no network, no sidecar. On-demand only.
- Pull workspace/project memory for prior decks, brand voice, or recurring talking points.
