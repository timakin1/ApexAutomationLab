---
id: understand-project
name: Ground in the open project
whenToUse: Ground in the open project before reasoning about its agents, workflows, prompts, knowledge, or memory — whenever the user asks about "this project", "the workflows here", "what prompts/agents exist", "what's in the vault", or asks you to plan/edit project operations. Run this once at the start of such work so your reasoning is anchored in the actual project graph, not assumptions.
componentIds: [display.heading, display.kpi-stat, composite.result-card]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

The `understand` plugin is a PURE-LOCAL project-graph scanner. It scans the OPEN project (no external I/O, no connection, no account), builds a node/edge ProjectGraph of the project's operations, and writes it to `.openanalyst/understand/project-graph.json` (+ `meta.json`). Drive it end-to-end with the four local script tools — there are no HTTP/MCP calls.

THE TOOLS (all `binding: script`, all local; `root` is optional and defaults to the open project):
  - understand.scan     — full pipeline: detect → scan → assemble → validate → WRITE the graph. Run this FIRST.
  - understand.summary  — structured counts { nodeCount, edgeCount, diagnosticCount, codeGraph, memoryLanes, generatedAt }. Reads the saved graph (scan-falls-back if absent).
  - understand.explain  — human text in mode `summary` | `workflow` | `prompts` | `status` (pass `workflowID` for `workflow`).
  - understand.get      — the raw saved ProjectGraph (+ meta): every node, edge, and diagnostic. Reads from disk only.

STANDARD FLOW (do this to ground yourself):
  1. Call understand.scan {} to build and save the graph for the open project. Read its `message`, `nodeCount`, `edgeCount`, `diagnosticCount`.
  2. Call understand.summary {} for the structured counts, OR understand.explain { mode:"summary" } for a readable overview (node kinds, edge kinds, memory lanes, code-graph detection).
  3. Drill in as needed:
     - understand.explain { mode:"prompts" } to inventory system/user/command-template/reference prompts.
     - understand.explain { mode:"workflow", workflowID:"<id>" } to see a workflow's command/template/output/required-inputs wiring.
     - understand.explain { mode:"status" } to check when the graph was generated and how many diagnostics it carries.
     - understand.get {} when you need to walk specific nodes/edges or list the raw diagnostics yourself.

RULES:
  - If understand.get / understand.summary report no graph (or `source:"scan-fallback"`), run understand.scan first so subsequent reads hit a saved, validated graph.
  - If understand.scan returns `{ ok:false, error }`, the graph failed validation (duplicate ids, dangling edges, invalid prompt role, or raw external memory in metadata) and was NOT written — surface the error; do not pretend a graph exists.
  - This is local and idempotent: re-running understand.scan simply rebuilds and overwrites the graph. Nothing leaves the machine; no connection or PAT is needed.
  - Other plugins (e.g. the CRM cross-functional-outreach skill) read the SAME `.openanalyst/understand/project-graph.json` — keep that path authoritative; scanning here refreshes it for everyone.
