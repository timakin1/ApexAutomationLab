---
name: deck.list_decks
whenToUse: When the user opens Decks or asks what presentations exist. The list tool behind the Decks native feature.
binding: script
target: app#listDecks
inputs: []
returns: json
---
List decks — each `{ id, title, subtitle, theme, audience, slideCount, status, active, updatedAt }`. The active deck is the one the canvas previews and slide edits default to.
