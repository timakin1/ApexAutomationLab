---
name: deck.update_slide
whenToUse: When the user edits a slide's title, bullets, layout, notes, or image.
binding: script
target: app#updateSlide
inputs: [deckId:string, id:string:required, layout:string, title:string, subtitle:string, bullets:string, notes:string, imageUrl:string]
returns: json
---
Update a slide in place. Only the fields you pass change. `bullets` (JSON array or newline/`;` list) replaces the slide's bullets when provided.
