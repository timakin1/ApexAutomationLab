---
name: shopify.set_focus
whenToUse: When the user changes the dashboard focus/range or clicks a question's "Load" without wanting a fresh fetch (e.g. "switch to the customers view", "show me the last 7 days"). Re-derives the focused view from the existing snapshot.
binding: script
target: app#setFocus
inputs: [focus:string, rangeDays:number, question:string, questionId:string]
returns: json
---
Update the dashboard selection WITHOUT refetching (port of Arjun's dashboardFocus/dashboardRange + questionByID).

1. Runs `scripts/app.ts` export `setFocus` with `{ focus, rangeDays, question, questionId }`.
2. `focus` ∈ overview|revenue|products|customers|campaigns|actions; `rangeDays` ∈ 7|30|90; `questionId` pulls focus + title from the catalog.
3. Re-stamps the existing snapshot's focus/range and appends a dashboard event. Returns `{ ok, focus, rangeDays, lastQuestion }`. Drives the account/canvas focus buttons + question-card Load actions.
