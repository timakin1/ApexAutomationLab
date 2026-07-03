---
name: deck.summary
whenToUse: When the user opens the Presentations account view or asks how many decks/slides they have.
binding: script
target: app#summary
inputs: []
returns: json
---
Summarize the presentations workspace — `{ deckCount, slideCount, activeDeck, activeDeckId, activeSlideCount }` from `output/presentations/state/decks.json`. The Account view binds these to the Overview KPIs.
