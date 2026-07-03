---
name: shopify.action_matrix
whenToUse: When the user asks "what should I do about my store?" or the canvas needs the "AI Action Matrix" table / recommendation queue.
binding: script
target: app#actionMatrix
inputs: []
returns: json
---

Derive the prioritized AI action matrix from the current snapshot.

1. Runs `Scripts/app.ts` export `actionMatrix`.
2. Covers revenue review, inventory risk, campaign context, and customer segments from `output/shopify/state/shopify.json`.
3. Feeds the canvas action matrix and recommendation queue. Write actions remain confirmation-gated through Shopify Admin API tools.
