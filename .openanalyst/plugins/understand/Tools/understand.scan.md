---
name: understand.scan
whenToUse: When you need to ground in the open project before reasoning about its agents, workflows, prompts, or knowledge — or when the user asks to "scan the project", "rebuild the project graph", or "re-understand this project". Run this FIRST; understand.summary / understand.explain / understand.get read what it writes.
binding: script
target: app#scan
inputs: [root:string]
returns: json
---
Scan the OPEN project and build its project-operation graph (local, no connection).

1. Runs `scripts/app.ts` export `scan` with `{ root? }`. `root` defaults to the open project (process.cwd()); pass an absolute path only to target a different directory (tests / headless).
2. Full pipeline: detect OpenAnalyst signals → walk the project lanes (manifest, configs, agents, commands, instructions, skills, knowledge/vault, templates, data/assets, artifacts, runtime tools) → assemble a node/edge ProjectGraph → validate it → write `.openanalyst/understand/project-graph.json` and `.openanalyst/understand/meta.json`.
3. Validation guards the write: a corrupt graph (duplicate ids, dangling edges, invalid prompt role, raw external memory in metadata) is rejected and `{ ok:false, error }` is returned instead of writing.
4. Returns `{ ok, root, graphPath, nodeCount, edgeCount, diagnosticCount, generatedAt, nodeKinds, edgeKinds, message }` — `message` is the human "graph saved with N nodes and M edges" line.
