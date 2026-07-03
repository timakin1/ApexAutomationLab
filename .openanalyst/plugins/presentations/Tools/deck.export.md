---
name: deck.export
whenToUse: When the user wants to export/download a deck as standalone HTML or Markdown.
binding: script
target: app#exportDeck
inputs: [deckId:string, format:string]
returns: json
---
Export a deck. `format` is "html" (a standalone, self-contained slide document) or "markdown". Returns `{ ok, format, count, data }`. Defaults to the active deck and HTML.
