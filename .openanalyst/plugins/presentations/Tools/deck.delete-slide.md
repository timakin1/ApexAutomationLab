---
name: deck.delete_slide
whenToUse: When the user removes a slide from a deck.
binding: script
target: app#deleteSlide
inputs: [deckId:string, id:string:required]
returns: json
---
Delete a slide by id (defaults to the active deck). Remaining slides re-number automatically.
