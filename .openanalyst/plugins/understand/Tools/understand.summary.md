---
name: understand.summary
whenToUse: When a UI/view (or you) needs the structured counts of the project graph — node/edge/diagnostic totals, whether a code graph was detected, the memory lanes, and when it was generated. The Account "Overview" KPIs bind to this.
binding: script
target: app#summary
inputs: [root:string]
returns: json
---
Structured counts for the project graph (local, no connection) — the view-binding wrapper over `explain({ mode: "summary" })`.

1. Runs `scripts/app.ts` export `summary` with `{ root? }`.
2. Reads the saved `.openanalyst/understand/project-graph.json`; if none exists yet it scans on the fly (no write).
3. Returns `{ generatedAt, nodeCount, edgeCount, diagnosticCount, codeGraph, memoryLanes, root }` where `codeGraph` is `"detected"|"not detected"` and `memoryLanes` is a comma-joined string (or `"none"`). The Account view's KPI items bind to these keys directly.
