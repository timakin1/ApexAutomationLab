---
name: crm.understand_project
whenToUse: When you want to ground CRM outreach in what the open project actually does — e.g. "understand the project, then reach out to prospects". Reads the 10xunderstand plugin's saved project graph to enrich CRM context.
binding: script
target: understand-project.ts
inputs: [root:string]
returns: json
---
Enrich CRM context from the 10xunderstand project graph (read-only, cross-functional).

1. Runs `scripts/understand-project.ts`, reading `<projectRoot>/.openanalyst/understand/project-graph.json` (project root = the open project / harness cwd, or pass `root`).
2. Returns `{ ok, source, found, nodeCount, edgeCount, workflows, agents, skills, commands, integrations, summary }`. It consumes the understand plugin's output — it never scans or writes.
3. If `source:"scan-fallback"` (no graph yet), run the `10xunderstand` tool with `mode:"scan"` (or `understand.scan`) first, then re-call. Feed the `summary`/`workflows` into `crm.email_contact` to tailor each message.
