# OA-13 Presentations

System plugin id: OA-13
Plugin id: presentations
Plugin app: Presentations

OA-13 Presentations is the active project's local deck authoring workspace. It
creates, edits, orders, previews, and exports slide decks from `output/presentations`
state without external auth or a sidecar runtime.

## Engine Priority

- Read this `Index.md` first when Presentations is opened or when the user asks
  to create, edit, preview, or export a deck.
- Use visible `deck.*` tools only. Tools files are metadata/routing
  declarations, not tool calls to invent from prose.
- Deck state is local and portable in `output/presentations/state/decks.json`.

## Session And Project Scope

- Opened plugin apps are session-scoped priority context.
- Decks, slides, notes, previews, exports, scripts, memories, and learnings stay
  under the active project's folders and plugin storage.
- Product Suite handle context is not presentation auth. Publishing a deck
  elsewhere requires a separate real publish/export tool.

## Action Rules

- Draft slide content directly and save it through declared deck tools.
- Use `deck.compose_canvas` for live preview artifacts and `deck.export` for
  export flows when visible.
- Never claim a deck was exported or published unless the corresponding real
  tool returned success.
