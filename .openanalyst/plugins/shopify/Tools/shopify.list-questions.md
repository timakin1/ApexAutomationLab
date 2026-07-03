---
name: shopify.list_questions
whenToUse: When the canvas needs the analysis-question card grid, or the user asks "what can you analyze about my store?".
binding: script
target: app#listQuestions
inputs: []
returns: json
---
Return the static analysis-question catalog (port of Arjun's dashboardQuestions).

1. Runs `scripts/app.ts` export `listQuestions` — returns `[{ id, focus, title, description }]` for revenue-change, campaign-efficiency, product-opportunities, customer-segments, safe-updates.
2. Feeds the canvas "Analysis Questions" card grid. Each card's `id` is passed back via `shopify.set_focus` (questionId) to load that view.
