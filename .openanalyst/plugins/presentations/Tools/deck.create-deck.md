---
name: deck.create_deck
whenToUse: When the user starts a new presentation (e.g. "make a 5-slide pitch deck for investors").
binding: script
target: app#createDeck
inputs: [title:string:required, subtitle:string, theme:string, audience:string]
returns: json
---
Create a deck and make it active. Seeds a title slide. `theme` is one of default|midnight|minimal|vibrant|mono. After creating, add slides with `deck.add_slide` or draft the whole deck with `deck.build_from_outline`.
