---
name: deck.compose_canvas
whenToUse: When the user asks to preview, build, or refresh the deck on the canvas (e.g. "show me the deck" or "preview my presentation").
binding: compose
target: presentations-canvas
inputs: [intent:string:required]
returns: json
---
Compose the Preview canvas from the global component pool.

1. Gather context: workspace summary (deck.summary) and the active deck's rendered structure (deck.render_block).
2. Compose using the component IDs declared in the manifest — a heading for the deck title, KPI stats for slide count, result cards per slide (title + layout).
3. ISOLATED: this writes ONLY the Presentations canvas. It never modifies another plugin's canvas.
