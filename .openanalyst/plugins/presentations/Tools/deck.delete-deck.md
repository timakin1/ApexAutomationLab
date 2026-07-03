---
name: deck.delete_deck
whenToUse: When the user deletes a presentation.
binding: script
target: app#deleteDeck
inputs: [id:string:required]
returns: json
---
Delete a deck by id. Confirm with the user before deleting.
