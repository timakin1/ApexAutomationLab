---
name: deck.build_from_outline
whenToUse: When the user asks to draft a whole presentation at once (e.g. "build a 6-slide deck on our Q3 results"). The agent structures an outline and this materializes every slide in one call.
binding: script
target: app#buildFromOutline
inputs: [deckId:string, title:string, theme:string, audience:string, outline:string, replace:boolean]
returns: json
---
Build a whole deck from a structured outline. `outline` is a JSON array of slide specs `{ layout?, title, subtitle?, bullets?, notes?, imageUrl? }` (or a markdown outline where each heading line is a slide title). Creates a new deck if none is targeted; `replace:true` clears existing slides first. The agent should draft real, audience-appropriate content — never placeholders.
