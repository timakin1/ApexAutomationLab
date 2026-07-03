---
name: understand.get
whenToUse: When you or a UI needs the FULL saved ProjectGraph (every node + edge + diagnostic) rather than a summary — e.g. to render the diagnostics list, walk specific nodes, or feed the graph to another reasoning step. Reads from disk only; does not re-scan.
binding: script
target: app#get
inputs: [root:string]
returns: json
---
Return the raw saved ProjectGraph JSON (+ meta) from disk (local, no connection).

1. Runs `scripts/app.ts` export `get` with `{ root? }`.
2. Reads `.openanalyst/understand/project-graph.json` and `.openanalyst/understand/meta.json` WITHOUT re-scanning.
3. Returns `{ ok, root, graph?, meta? }`. If the project was never scanned, `graph` is `undefined` — prompt the user (or call `understand.scan`) first. The Account "Diagnostics" list repeats over `graph.diagnostics`.
