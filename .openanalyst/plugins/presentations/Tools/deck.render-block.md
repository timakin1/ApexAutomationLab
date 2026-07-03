---
name: deck.render_block
whenToUse: When the canvas/preview needs the active deck rendered as live HTML (the artifact surface), or to inspect the rendered structure.
binding: script
target: app#renderBlock
inputs: [deckId:string]
returns: json
---
Render the active deck (or `deckId`) to live HTML for the Preview artifact — returns `{ ok, deckId, title, slideCount, html, slides }`. The compose tool uses this to fill the canvas with the rendered deck.
