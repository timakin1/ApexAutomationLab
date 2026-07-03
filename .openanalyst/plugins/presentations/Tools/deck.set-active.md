---
name: deck.set_active
whenToUse: When the user switches which deck is active (the one the canvas previews and edits default to).
binding: script
target: app#setActiveDeck
inputs: [id:string:required]
returns: json
---
Set the active deck by id.
