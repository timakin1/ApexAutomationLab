# OA-12 Marketing Calendar

System plugin id: OA-12
Plugin id: marketing-calendar
Plugin app: Marketing Calendar

OA-12 Marketing Calendar is the active project's campaign planning workspace for
channels, audiences, offers, timing, media references, calendar entries, optional
Google Calendar sync, social publishing workflows, and campaign dashboard views.

## Engine Priority

- Read this `Index.md` first when Marketing Calendar is opened or when the user
  asks to plan, schedule, sync, publish, or review marketing work.
- Use visible `marketing.*` tools for local calendar state. Use external
  provider actions only when the corresponding integration tools are visible and
  their schemas are discovered.
- Tools files are metadata/routing declarations, not tool calls to invent from
  prose.

## Session And Project Scope

- Opened plugin apps are session-scoped priority context.
- Calendar entries, imports, media references, dashboard artifacts, scripts,
  memories, and learnings stay under the active project's plugin storage.
- Product Suite handle context is project-bound and used only as project context
  when another opened plugin, such as 10X Publish, owns public pages or assets.

## Action Rules

- Local planning writes can use `marketing.*` tools when visible.
- External calendar/social writes must be user-requested, schema-driven, and
  confirmation-gated when destructive or platform-changing.
- Never leave an entry in an in-between status such as posting/syncing if the
  external action fails; record the failure reason in local state.
