---
name: deck.get_deck
whenToUse: When the user opens a single deck's detail page or asks to see a deck's slides. The detail tool behind the Decks native feature.
binding: script
target: app#getDeck
inputs: [id:string]
returns: json
---
Return one deck's full detail `{ deck }` — its title/theme/audience and ordered slides (each with layout, title, bullets, notes). Omit `id` to get the active deck.
