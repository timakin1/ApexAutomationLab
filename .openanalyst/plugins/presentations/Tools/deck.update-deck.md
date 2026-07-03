---
name: deck.update_deck
whenToUse: When the user changes a deck's title, subtitle, theme, or audience.
binding: script
target: app#updateDeck
inputs: [id:string, title:string, subtitle:string, theme:string, audience:string]
returns: json
---
Update a deck's metadata. Omit `id` to update the active deck. `theme` is one of default|midnight|minimal|vibrant|mono.
