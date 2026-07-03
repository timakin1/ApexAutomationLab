---
name: deck.add_slide
whenToUse: When the user adds a slide to a deck, or the agent drafts the next slide's content.
binding: script
target: app#addSlide
inputs: [deckId:string, layout:string, title:string:required, subtitle:string, bullets:string, notes:string, imageUrl:string, position:number]
returns: json
---
Add a slide to a deck (defaults to the active deck). `layout` is one of title|bullets|two-column|quote|image|section. `bullets` is a JSON array or a newline/`;` list. `notes` are speaker notes. `position` (1-based) inserts before that slide; omit to append.
