// crm.understand_project — read the 10xunderstand plugin's saved ProjectGraph
// (<projectRoot>/.openanalyst/understand/project-graph.json) to ENRICH CRM
// context for outreach. Cross-functional, READ-ONLY: it consumes the understand
// plugin's output; it does not scan or write. If the graph is absent it tells
// the caller to run the 10xunderstand scan first (source:"scan-fallback").
//
// ADDITIVE + portable: node:fs/promises only, no host APIs, no crm-store writes.

import { readFile } from "node:fs/promises"
import path from "node:path"

function asString(v: unknown): string {
  return v === undefined || v === null ? "" : String(v)
}

// Project root = the OPEN project (harness cwd), matching the understand plugin's
// own root resolution (inputs.root || process.cwd()).
function projectRoot(i: { root?: string }): string {
  const r = asString(i?.root).trim()
  return r || process.cwd()
}

export default async function run(i: { root?: string } = {}) {
  const root = projectRoot(i)
  const graphPath = path.join(root, ".openanalyst", "understand", "project-graph.json")

  let graph: any
  try {
    graph = JSON.parse(await readFile(graphPath, "utf8"))
  } catch {
    return {
      ok: true,
      source: "scan-fallback",
      root,
      graphPath,
      found: false,
      summary:
        "No saved project graph yet. Run the 10xunderstand tool with mode:'scan' (or understand.scan), then re-call crm.understand_project to enrich outreach.",
    }
  }

  const nodes: any[] = Array.isArray(graph?.nodes) ? graph.nodes : []
  const edges: any[] = Array.isArray(graph?.edges) ? graph.edges : []
  const diagnostics: any[] = Array.isArray(graph?.diagnostics) ? graph.diagnostics : []
  const kindOf = (k: string) => nodes.filter((n) => asString(n?.kind) === k)
  const labels = (k: string, max = 8) =>
    kindOf(k)
      .map((n) => asString(n?.label || n?.id))
      .filter(Boolean)
      .slice(0, max)

  const workflows = labels("workflow")
  const agents = labels("agent")
  const skills = labels("skill")
  const commands = labels("command")
  const externals = labels("external")

  return {
    ok: true,
    source: "graph",
    root,
    graphPath,
    found: true,
    generatedAt: asString(graph?.generatedAt),
    nodeCount: nodes.length,
    edgeCount: edges.length,
    diagnosticCount: diagnostics.length,
    codeGraph: nodes.some((n) => asString(n?.kind) === "code_graph") ? "detected" : "not detected",
    workflows,
    agents,
    skills,
    commands,
    integrations: externals,
    summary: `Project graph: ${nodes.length} nodes / ${edges.length} edges. Workflows: ${
      workflows.join(", ") || "none"
    }. Agents: ${agents.join(", ") || "none"}. Skills: ${
      skills.join(", ") || "none"
    }. Use this to tailor outreach (crm.email_contact) to what the project actually does.`,
  }
}
