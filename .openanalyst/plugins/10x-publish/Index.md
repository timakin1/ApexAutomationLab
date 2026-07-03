# OA-07 10X Publish

System plugin id: OA-07
Plugin id: 10x-publish
Plugin app: 10X Publish

OA-07 10X Publish is the active project's Product Suite handle workspace. It
plans static HTML/CSS/JS pages, edits them in the isolated canvas, resolves the
project-bound handle, discovers the live handle MCP catalog, and publishes only
through returned tool schemas.

## Engine Priority

- Read this `Index.md` first when 10X Publish is opened or the user asks to make
  pages, sites, assets, or HTML live.
- Treat capital-start Markdown files as priority context. `.md`, `.Md`, and
  `.MD` are equivalent.
- Skills are reusable workflows. Tools files are metadata/routing declarations,
  not tool calls to invent from prose.
- Only call real tools visible in the active runtime schema/session. For Product
  Suite MCP work, discover the catalog first and call only returned tool names
  with their exact schemas.

## Session And Project Scope

- Opened plugin apps are session-scoped priority context. Switching chat
  sessions can switch the right-panel app container.
- 10X Publish definitions, skills, agents, tools metadata, and reusable scripts
  stay under `.openanalyst/plugins/10x-publish`. Page plans, canvas artifacts,
  annotations, local state, exports, and publish output stay under
  `output/10x-publish` or declared project-scoped runtime stores.
- Use only the Product Suite handle bound to the active project. Never silently
  fall back to another account or handle.

## Data Planes

- Product Suite account and handle: project-bound handle context from Settings.
- Live handle MCP: `https://{handle}.mcp.10x.in/mcp`, discovered before calls.
- Plugin output: page records, plans, canvas artifacts, annotations, and local
  state under `output/10x-publish`.
- Cross-plugin context: Design Studio and 10X Memory can inform pages when
  opened or project-readable.

## Action Rules

- Publishing is a real external write. Preview and validate first, show the
  target handle/page/slug, and publish only after user approval when approval is
  required by the workflow.
- Do not invent `handle.*` or tool names. Use declared scripts or the
  discovered MCP catalog.
- If the project has no bound handle or the catalog is unavailable, say that
  directly and continue with local planning/canvas work.
