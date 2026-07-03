---
name: deck.reorder_slides
whenToUse: When the user reorders the slides in a deck.
binding: script
target: app#reorderSlides
inputs: [deckId:string, order:string]
returns: json
---
Reorder a deck's slides. `order` is a JSON array (or comma/newline list) of slide ids in the new order; any slides not named are appended in their current order.
