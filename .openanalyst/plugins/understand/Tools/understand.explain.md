---
name: understand.explain
whenToUse: When the user wants a human explanation of the project graph — an overview ("summarize the project graph"), a specific workflow's wiring ("explain workflow X"), the prompt inventory ("list prompt roles / system vs user prompts"), or the graph's freshness ("graph status").
binding: script
target: app#explain
inputs: [mode:string, workflowID:string, root:string]
returns: json
---
Explain the saved project graph as text (local, no connection).

1. Runs `scripts/app.ts` export `explain` with `{ mode?, workflowID?, root? }`.
2. `mode` is one of `summary` (default) | `workflow` | `prompts` | `status`. For `mode:workflow`, pass `workflowID` (the workflow's id/label).
3. Reads the saved `.openanalyst/understand/project-graph.json`. If none exists yet, it scans on the fly (assemble from a fresh scan) WITHOUT writing — so explain always returns something even before a scan.
4. Returns `{ ok, mode, text, source }` where `source` is `'graph'` (read from disk) or `'scan-fallback'` (computed on the fly), and `text` is the formatted explanation.
