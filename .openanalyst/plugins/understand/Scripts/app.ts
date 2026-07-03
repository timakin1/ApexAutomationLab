// scripts/app.ts — plugin "understand", the cohesive app module.
//
// PURE-LOCAL project-graph scanner. connection = none, ioTools = []. It scans the
// OPEN PROJECT (no external I/O), builds a node/edge ProjectGraph, writes it to
//   <projectRoot>/.openanalyst/understand/project-graph.json   (the graph)
//   <projectRoot>/.openanalyst/understand/meta.json            (lightweight meta)
// and returns a text/JSON summary. The graph file IS the state — there is no
// plugin-local JSON store, because understand scans the USER'S project, not the
// plugin's own folder.
//
// This single file consolidates the NINE origin modules (types, markdown, json,
// detect, scan, assemble, explain, validate, storage) + the index orchestration
// into one coherent app, exposing four NAMED async handlers — the app# targets
// the thin tools/*.md bind to:
//
//   scan(inputs)    → full pipeline: detect → scan → assemble → validate → write
//   explain(inputs) → read the saved graph (scan-fallback if absent) → text
//   summary(inputs) → structured counts the account view binds to
//   get(inputs)     → raw saved ProjectGraph JSON (+ meta), no re-scan
//
// CRITICAL ADAPTATIONS vs origin/main:
//   1. project root = inputs.root || process.cwd() (the open project) — NOT the
//      plugin folder; the harness runs cwd = the open project.
//   2. Bun.file()/Bun.write() → node:fs/promises readFile/writeFile/mkdir.
//   3. output path .openanalyst/understand/project-graph.json kept verbatim.

import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

// ── small fs helper (replaces the per-file `exists`) ─────────────────────────
const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false,
  )

// Project root resolved from inputs, defaulting to the open project's cwd. This
// is DELIBERATELY different from crm-store's import.meta.url self-dir: understand
// scans the USER'S project, never the plugin folder. The optional `root` input
// lets tests / headless runs target any directory.
const projectRoot = (inputs: Record<string, unknown> | undefined) =>
  (typeof inputs?.root === "string" && inputs.root.trim()) || process.cwd()

// ============================================================================
// FILE: types.ts
// ============================================================================
const graphVersion = 1 as const

type ProjectNodeKind =
  | "project"
  | "manifest"
  | "config"
  | "session_starter"
  | "workflow"
  | "agent"
  | "command"
  | "instruction"
  | "skill"
  | "runtime_tool"
  | "vault"
  | "vault_hub"
  | "vault_entity"
  | "vault_source"
  | "vault_workflow"
  | "vault_decision"
  | "vault_deliverable"
  | "vault_report"
  | "vault_resolver"
  | "knowledge"
  | "template"
  | "artifact"
  | "data_source"
  | "memory_contract"
  | "code_graph"
  | "diagnostic"
  | "unresolved_reference"
  | "external"

type PromptRole = "system_prompt" | "user_prompt" | "command_template" | "reference_only"

type EdgeKind =
  | "declares"
  | "suggests_prompt"
  | "uses_prompt"
  | "defines_workflow"
  | "runs_command"
  | "uses_template"
  | "writes_artifact"
  | "requires_input"
  | "selects_agent"
  | "injects_instruction"
  | "grants_permission"
  | "loads_skill"
  | "describes_memory"
  | "queries_memory"
  | "persists_memory"
  | "references"
  | "backs"
  | "relates_to_code"

type ProjectGraphNode = {
  id: string
  kind: ProjectNodeKind
  label: string
  path?: string
  promptRole?: PromptRole
  metadata?: Record<string, unknown>
}

type ProjectGraphEdge = {
  id: string
  kind: EdgeKind
  from: string
  to: string
  metadata?: Record<string, unknown>
}

type ProjectDiagnostic = {
  level: "info" | "warning" | "error"
  code: string
  message: string
  path?: string
}

type ProjectGraph = {
  version: typeof graphVersion
  root: string
  generatedAt: string
  nodes: ProjectGraphNode[]
  edges: ProjectGraphEdge[]
  diagnostics: ProjectDiagnostic[]
}

const nodeID = (kind: ProjectNodeKind, key: string) => `${kind}:${key}`
const edgeID = (kind: EdgeKind, from: string, to: string) => `${kind}:${from}:${to}`

// ============================================================================
// FILE: markdown.ts  (extractMarkdownFacts + frontmatter + reference regexes)
// ============================================================================
type MarkdownFacts = {
  frontmatter: Record<string, string>
  headings: string[]
  references: string[]
  body: string
}

const localReferencePattern =
  /(?:^|[\s"'(`])((?:\.{1,2}\/)?[A-Za-z0-9._@-]+(?:\/[A-Za-z0-9._@-]+)+\.(?:md|json|jsonc|csv|tsv|txt|png|jpg|jpeg|webp|svg|html|pdf|docx))\b/gi
const wikiReferencePattern = /\[\[([^\]\|#]+)(?:#[^\]\|]+)?(?:\|[^\]]+)?\]\]/g

const extractMarkdownFacts = (text: string): MarkdownFacts => {
  const frontmatterEnd = text.startsWith("---\n") ? text.indexOf("\n---", 4) : -1
  const frontmatterText = frontmatterEnd === -1 ? "" : text.slice(4, frontmatterEnd)
  const body = frontmatterEnd === -1 ? text : text.slice(frontmatterEnd + 4).replace(/^\n/, "")

  return {
    frontmatter: parseFrontmatter(frontmatterText),
    headings: body
      .split(/\r?\n/)
      .map((line) => line.match(/^#{1,6}\s+(.+)$/)?.[1]?.trim())
      .filter((heading): heading is string => heading !== undefined && heading.length > 0),
    references: Array.from(
      new Set([
        ...Array.from(text.matchAll(localReferencePattern)).map((match) => match[1]!),
        ...Array.from(text.matchAll(wikiReferencePattern)).map((match) => match[1]!.trim()),
      ]),
    ),
    body,
  }
}

const parseFrontmatter = (text: string): Record<string, string> =>
  Object.fromEntries(
    text
      .split(/\r?\n/)
      .map((line) => line.match(/^([A-Za-z0-9_-]+):\s*(.+?)\s*$/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => [match[1]!, unquote(match[2]!)]),
  )

const unquote = (value: string) => value.replace(/^['"]|['"]$/g, "")

// ============================================================================
// FILE: json.ts  (readJsonLikeFile — Bun.file → readFile)
// ============================================================================
type JsonLikeReadResult = { data?: unknown; diagnostics: ProjectDiagnostic[] }

const readJsonLikeFile = async (file: string): Promise<JsonLikeReadResult> => {
  const text = await readFile(file, "utf8") // PORT: was Bun.file(file).text()
  return parseJsonLikeText(text, file)
}

const parseJsonLikeText = (text: string, file?: string): JsonLikeReadResult => {
  const parsed = parseJson(cleanJsonLikeText(text))
  if (parsed.success) return { data: parsed.data, diagnostics: [] }
  return {
    data: undefined,
    diagnostics: [{ level: "error", code: "json_parse_failed", message: parsed.error.message, path: file }],
  }
}

const cleanJsonLikeText = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .replace(/,\s*([}\]])/g, "$1")

const parseJson = (
  text: string,
): { success: true; data: unknown } | { success: false; error: Error } => {
  try {
    return { success: true, data: JSON.parse(text) }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error : new Error("Unable to parse JSON") }
  }
}

// ============================================================================
// FILE: detect.ts  (detectOpenAnalystProject)
// ============================================================================
const detectionSignals = [
  "harness.manifest.json",
  "openanalyst.jsonc",
  ".openanalyst",
  "knowledge/starter-context.md",
  "knowledge/modules",
]

type DetectionResult = {
  isOpenAnalystProject: boolean
  confidence: "none" | "medium" | "high"
  signals: string[]
  diagnostics: ProjectDiagnostic[]
}

const detectOpenAnalystProject = async (root: string): Promise<DetectionResult> => {
  const signals = (
    await Promise.all(
      detectionSignals.map((signal) => exists(path.join(root, signal)).then((found) => (found ? signal : undefined))),
    )
  ).filter((signal): signal is string => signal !== undefined)

  if (signals.length === 0) {
    return {
      isOpenAnalystProject: false,
      confidence: "none",
      signals,
      diagnostics: [
        {
          level: "warning",
          code: "openanalyst_project_not_detected",
          message:
            "No OpenAnalyst project signals were found. Expected harness.manifest.json, openanalyst.jsonc, .openanalyst, or knowledge folders.",
        },
      ],
    }
  }

  return {
    isOpenAnalystProject: true,
    confidence: signals.length >= 2 ? "high" : "medium",
    signals,
    diagnostics: [],
  }
}

// ============================================================================
// FILE: scan.ts  (scanProject — Bun.file → readFile, walkFiles toSorted kept)
// ============================================================================
type ScanFileRecord = {
  path: string
  promptRole?: PromptRole
  frontmatter?: Record<string, string>
  headings?: string[]
  references?: string[]
  body?: string
}

type ProjectScanManifest = {
  root: string
  detection: DetectionResult
  manifest?: { path: string; data?: unknown }
  vaultManifest?: { path: string; data?: unknown }
  configs: Array<{ path: string; data?: unknown }>
  agents: ScanFileRecord[]
  commands: ScanFileRecord[]
  instructions: ScanFileRecord[]
  skills: ScanFileRecord[]
  knowledge: ScanFileRecord[]
  templates: ScanFileRecord[]
  dataSources: ScanFileRecord[]
  assets: ScanFileRecord[]
  artifacts: ScanFileRecord[]
  runtimeTools: ScanFileRecord[]
  codeGraph: { detected: boolean; path?: string }
  diagnostics: ProjectDiagnostic[]
}

type JsonScanRecord = { path: string; data?: unknown; diagnostics: ProjectDiagnostic[] }

const scanProject = async (root: string): Promise<ProjectScanManifest> => {
  const detection = await detectOpenAnalystProject(root)
  const manifest = await readProjectJson(root, "harness.manifest.json")
  const vaultManifest = await readProjectJson(root, "knowledge/vault/manifest.json")
  const configs = (
    await Promise.all(["openanalyst.jsonc", ".openanalyst/openanalyst.jsonc"].map((file) => readProjectJson(root, file)))
  ).filter((file): file is JsonScanRecord => file !== undefined)
  const codeGraphDetected = await exists(path.join(root, ".openanalyst/graph"))

  return {
    root,
    detection,
    manifest: manifest ? { path: manifest.path, data: manifest.data } : undefined,
    vaultManifest: vaultManifest ? { path: vaultManifest.path, data: vaultManifest.data } : undefined,
    configs: configs.map((config) => ({ path: config.path, data: config.data })),
    agents: await scanMarkdownLane(root, ".openanalyst/agents", "system_prompt"),
    commands: await scanMarkdownLane(root, ".openanalyst/commands", "command_template"),
    instructions: await scanMarkdownLane(root, ".openanalyst/instructions", "system_prompt"),
    skills: await scanSkillLane(root, ".openanalyst/skills"),
    knowledge: [
      ...(await scanMarkdownLane(root, "knowledge", "reference_only")),
      ...(await scanMarkdownLane(root, "docs", "reference_only")),
    ],
    templates: await scanMarkdownLane(root, "templates"),
    dataSources: await scanPathLane(root, "data"),
    assets: await scanPathLane(root, "assets"),
    artifacts: [...(await scanPathLane(root, "output")), ...(await scanPathLane(root, "reports"))],
    runtimeTools: await scanPathLane(root, "tools"),
    codeGraph: codeGraphDetected ? { detected: true, path: ".openanalyst/graph" } : { detected: false },
    diagnostics: [
      ...detection.diagnostics,
      ...(manifest?.diagnostics ?? []),
      ...(vaultManifest?.diagnostics ?? []),
      ...configs.flatMap((config) => config.diagnostics),
    ],
  }
}

const readProjectJson = async (root: string, file: string): Promise<JsonScanRecord | undefined> => {
  if (!(await exists(path.join(root, file)))) return
  const result = await readJsonLikeFile(path.join(root, file))
  return { path: file, data: result.data, diagnostics: result.diagnostics }
}

const scanMarkdownLane = async (root: string, directory: string, promptRole?: PromptRole) =>
  Promise.all(
    (await walkFiles(path.join(root, directory))).filter(isTextFile).map((file) => scanMarkdownFile(root, file, promptRole)),
  )

const scanSkillLane = async (root: string, directory: string) =>
  Promise.all(
    (await walkFiles(path.join(root, directory)))
      .filter((file) => path.basename(file) === "SKILL.md")
      .map((file) => scanMarkdownFile(root, file, "reference_only")),
  )

const scanPathLane = async (root: string, directory: string) =>
  (await walkFiles(path.join(root, directory))).map((file) => ({ path: relativePath(root, file) }))

const scanMarkdownFile = async (root: string, file: string, promptRole?: PromptRole): Promise<ScanFileRecord> => {
  const facts = extractMarkdownFacts(await readFile(file, "utf8")) // PORT: was Bun.file(file).text()
  return {
    path: relativePath(root, file),
    promptRole,
    frontmatter: facts.frontmatter,
    headings: facts.headings,
    references: facts.references,
    body: facts.body,
  }
}

const walkFiles = async (directory: string): Promise<string[]> => {
  if (!(await exists(directory))) return []
  return (
    await Promise.all(
      (await readdir(directory, { withFileTypes: true })).map((entry) =>
        entry.isDirectory()
          ? walkFiles(path.join(directory, entry.name))
          : Promise.resolve(entry.isFile() ? [path.join(directory, entry.name)] : []),
      ),
    )
  )
    .flat()
    .slice()
    .sort() // deterministic sort for stable graph output (toSorted equiv, Node-safe)
}

const isTextFile = (file: string) => /\.(base|canvas|md|mdx|txt)$/i.test(file)

const relativePath = (root: string, file: string) => path.relative(root, file).split(path.sep).join("/")

// ============================================================================
// FILE: assemble.ts  (assembleProjectGraph)
// ============================================================================
const assembleProjectGraph = (scan: ProjectScanManifest): ProjectGraph => {
  const nodes = new Map<string, ProjectGraphNode>()
  const edges = new Map<string, ProjectGraphEdge>()
  const pathIndex = new Map<string, string>()
  const titleIndex = new Map<string, string>()

  const addNode = (node: ProjectGraphNode) => {
    nodes.set(node.id, node)
    if (node.path) {
      pathIndex.set(node.path, node.id)
      addAlias(node.id, path.basename(node.path))
      addAlias(node.id, path.basename(node.path, path.extname(node.path)))
    }
    return node.id
  }
  const addPathNode = (kind: ProjectNodeKind, file: ScanFileRecord, fallbackLabel?: string) => {
    const id = addNode({
      id: nodeID(kind, file.path),
      kind,
      label: fallbackLabel ?? file.frontmatter?.title ?? path.basename(file.path),
      path: file.path,
      promptRole: file.promptRole,
      metadata: compactMetadata({
        frontmatter: file.frontmatter,
        headings: file.headings,
        references: file.references,
      }),
    })
    addAlias(id, file.frontmatter?.title)
    return id
  }
  const addEdge = (kind: EdgeKind, from: string, to: string, metadata?: Record<string, unknown>) =>
    edges.set(edgeID(kind, from, to), { id: edgeID(kind, from, to), kind, from, to, metadata })

  const project = addNode({ id: nodeID("project", "."), kind: "project", label: "Project", path: "." })

  const manifest = scan.manifest
    ? addNode({
        id: nodeID("manifest", scan.manifest.path),
        kind: "manifest",
        label: scan.manifest.path,
        path: scan.manifest.path,
      })
    : undefined
  if (manifest) addEdge("declares", project, manifest)

  const configNodes = scan.configs.map((config) =>
    addNode({ id: nodeID("config", config.path), kind: "config", label: config.path, path: config.path }),
  )
  configNodes.map((config) => addEdge("declares", project, config))

  const vaultFiles = scan.knowledge.filter(isVaultFile)
  const genericKnowledge = scan.knowledge.filter((file) => !isVaultFile(file))
  const vault =
    scan.vaultManifest || vaultFiles.length > 0
      ? addNode({
          id: nodeID("vault", "knowledge/vault"),
          kind: "vault",
          label: vaultTitle(scan.vaultManifest?.data),
          path: "knowledge/vault",
          metadata: compactMetadata({
            manifest: scan.vaultManifest?.data,
            manifestPath: scan.vaultManifest?.path,
          }),
        })
      : undefined
  if (vault) addEdge("declares", project, vault)

  scan.agents.map((file) => addPathNode("agent", file))
  scan.commands.map((file) => addPathNode("command", file))
  scan.instructions.map((file) => addPathNode("instruction", file))
  scan.skills.map((file) => addPathNode("skill", file))
  genericKnowledge.map((file) => addPathNode("knowledge", file))
  vaultFiles.map((file) => {
    const node = addPathNode(vaultNodeKind(file), file)
    if (vault) addEdge("declares", vault, node)
  })
  scan.templates.map((file) => addPathNode("template", file))
  scan.dataSources.map((file) => addPathNode("data_source", file))
  scan.assets.map((file) => addPathNode("data_source", file))
  scan.artifacts.map((file) => addPathNode("artifact", file))
  scan.runtimeTools.map((file) => addPathNode("runtime_tool", file))

  if (scan.codeGraph.detected) {
    const codeGraph = addNode({
      id: nodeID("code_graph", scan.codeGraph.path ?? ".openanalyst/graph"),
      kind: "code_graph",
      label: "OpenAnalyst code graph",
      path: scan.codeGraph.path ?? ".openanalyst/graph",
    })
    addEdge("relates_to_code", project, codeGraph)
  }

  scan.diagnostics.map((diagnostic, index) =>
    addNode({
      id: nodeID("diagnostic", `${diagnostic.code}:${diagnostic.path ?? index}`),
      kind: "diagnostic",
      label: diagnostic.code,
      path: diagnostic.path,
      metadata: diagnostic,
    }),
  )

  if (manifest && scan.manifest) {
    sessionStarters(scan.manifest?.data).map((starter) => {
      const starterNode = addNode({
        id: nodeID("session_starter", starter.title),
        kind: "session_starter",
        label: starter.title,
        promptRole: "user_prompt",
        metadata: { prompt: starter.prompt },
      })
      addEdge("suggests_prompt", manifest, starterNode)
      addReferences(starterNode, "uses_prompt", extractMarkdownFacts(starter.prompt).references)
      addMemoryEdges(starterNode, starter.prompt)
    })

    workflows(scan.manifest?.data).map((workflow) => {
      const workflowNode = addNode({
        id: nodeID("workflow", workflow.id),
        kind: "workflow",
        label: workflow.id,
        metadata: workflow.raw,
      })
      addEdge("defines_workflow", manifest, workflowNode)
      if (workflow.command) addEdge("runs_command", workflowNode, resolvePathTarget(workflow.command, "command"))
      if (workflow.template) addEdge("uses_template", workflowNode, resolvePathTarget(workflow.template, "template"))
      if (workflow.output) addEdge("writes_artifact", workflowNode, ensureArtifact(workflow.output))
      workflow.requiredInputs.map((input) => addEdge("requires_input", workflowNode, ensureInput(input)))
      if (workflow.memoryScope) addMemoryEdges(workflowNode, workflow.memoryScope)
    })

    if (memoryProvider(scan.manifest?.data)) {
      const contract = addNode({
        id: nodeID("memory_contract", `${scan.manifest.path}:memory`),
        kind: "memory_contract",
        label: "Manifest memory contract",
        path: scan.manifest.path,
        metadata: { provider: memoryProvider(scan.manifest.data) },
      })
      addEdge("describes_memory", manifest, contract)
      addMemoryEdges(contract, memoryProvider(scan.manifest.data) ?? "")
    }
  }

  scan.configs.map((config) => {
    const configID = nodeID("config", config.path)
    configInstructions(config.data).map((instruction) =>
      addEdge("injects_instruction", configID, resolvePathTarget(instruction, "instruction")),
    )
    const defaultAgent = configDefaultAgent(config.data)
    if (defaultAgent) addEdge("selects_agent", configID, resolveAgentTarget(defaultAgent))
  })

  scan.commands.map((file) => {
    const commandID = nodeID("command", file.path)
    const agent = file.frontmatter?.agent
    if (agent) addEdge("selects_agent", commandID, resolveAgentTarget(agent))
    addReferences(commandID, "references", file.references ?? [])
    addMemoryEdges(commandID, file.body ?? "")
  })

  scan.agents.map((file) => {
    const agentID = nodeID("agent", file.path)
    addReferences(agentID, "references", file.references ?? [])
    addMemoryEdges(agentID, file.body ?? "")
  })

  ;[...scan.instructions, ...scan.skills, ...genericKnowledge, ...vaultFiles, ...scan.templates].map((file) =>
    addReferences(pathIndex.get(file.path) ?? nodeID("knowledge", file.path), "references", file.references ?? []),
  )

  return {
    version: graphVersion,
    root: scan.root,
    generatedAt: new Date().toISOString(),
    nodes: Array.from(nodes.values()),
    edges: Array.from(edges.values()),
    diagnostics: scan.diagnostics,
  }

  function addReferences(from: string, kind: EdgeKind, references: string[]) {
    references.map((reference) => addEdge(kind, from, resolvePathTarget(reference)))
  }

  function resolvePathTarget(file: string, preferredKind?: ProjectNodeKind) {
    const normalized = normalizeProjectPath(file)
    const vaultNormalized = normalizeVaultPath(normalized)
    const existing = pathIndex.get(normalized)
    if (existing) return existing
    const vaultExisting = pathIndex.get(vaultNormalized) ?? pathIndex.get(`${vaultNormalized}.md`)
    if (vaultExisting) return vaultExisting
    const titled = titleIndex.get(titleKey(normalized)) ?? titleIndex.get(titleKey(vaultNormalized))
    if (titled) return titled
    if (preferredKind === "artifact") return ensureArtifact(vaultNormalized)
    return addNode({
      id: nodeID("unresolved_reference", vaultNormalized),
      kind: "unresolved_reference",
      label: vaultNormalized,
      path: vaultNormalized,
    })
  }

  function addAlias(id: string, value?: string) {
    if (!value) return
    const key = titleKey(value)
    if (!titleIndex.has(key)) titleIndex.set(key, id)
  }

  function ensureArtifact(file: string) {
    const normalized = normalizeProjectPath(file)
    return (
      pathIndex.get(normalized) ??
      addNode({
        id: nodeID("artifact", normalized),
        kind: "artifact",
        label: path.basename(normalized),
        path: normalized,
      })
    )
  }

  function ensureInput(input: string) {
    return addNode({
      id: nodeID("data_source", `input:${input}`),
      kind: "data_source",
      label: `Input: ${input}`,
      metadata: { input },
    })
  }

  function resolveAgentTarget(agent: string) {
    return pathIndex.get(`.openanalyst/agents/${agent}.md`) ?? resolvePathTarget(`.openanalyst/agents/${agent}.md`, "agent")
  }

  function addMemoryEdges(from: string, text: string) {
    memoryReferences(text).map((memory) => {
      const external = ensureExternal(memory)
      addEdge(memoryPersistText(text) ? "persists_memory" : "queries_memory", from, external)
    })
  }

  function ensureExternal(name: string) {
    return addNode({ id: nodeID("external", name), kind: "external", label: name })
  }
}

const normalizeProjectPath = (file: string) => file.replace(/\\/g, "/").replace(/^\.\//, "")

const normalizeVaultPath = (file: string) => {
  if (file.startsWith("wiki/")) return `knowledge/vault/${file.slice(5)}`
  if (file.startsWith("_attachments/")) return `assets/vault/${file.slice(13)}`
  if (file.startsWith("_templates/")) return `templates/vault/${file.slice(11)}`
  return file
}

const titleKey = (value: string) =>
  value
    .replace(/\\/g, "/")
    .replace(/^\.\//, "")
    .replace(/^knowledge\/vault\//, "")
    .replace(/^wiki\//, "")
    .replace(/\.(base|canvas|html|md|mdx|svg)$/i, "")
    .toLowerCase()

const isVaultFile = (file: ScanFileRecord) =>
  file.path.startsWith("knowledge/vault/") ||
  file.frontmatter?.vault_schema !== undefined ||
  file.frontmatter?.brain_schema !== undefined

const vaultNodeKind = (file: ScanFileRecord): ProjectNodeKind => {
  const type = file.frontmatter?.type?.toLowerCase()
  if (type === "resolver" || path.basename(file.path).toLowerCase() === "resolver.md") return "vault_resolver"
  if (type === "flow" || file.path.includes("/flows/")) return "vault_workflow"
  if (type === "source" || type === "source-guide" || file.path.includes("/sources/")) return "vault_source"
  if (type?.startsWith("decision") || file.path.includes("/decisions/")) return "vault_decision"
  if (type === "deliverable" || file.path.includes("/deliverables/")) return "vault_deliverable"
  if (type === "report" || file.path.includes("/reports/")) return "vault_report"
  if (
    type === "hot" ||
    type === "index" ||
    type === "log" ||
    type === "meta" ||
    type === "overview" ||
    path.basename(file.path).startsWith("_index") ||
    file.path.includes("/meta/") ||
    file.path.includes("/canvases/")
  ) {
    return "vault_hub"
  }
  return "vault_entity"
}

const vaultTitle = (data: unknown) => asString(asRecord(data)?.title) ?? "Vault"

const compactMetadata = (metadata: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(metadata).filter(([, value]) => value !== undefined))

const asRecord = (value: unknown) =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined

const asString = (value: unknown) => (typeof value === "string" && value.length > 0 ? value : undefined)

const asStringArray = (value: unknown) =>
  Array.isArray(value) ? value.map(asString).filter((item): item is string => item !== undefined) : []

const sessionStarters = (data: unknown) =>
  Array.isArray(asRecord(data)?.session_starters)
    ? (asRecord(data)!.session_starters as unknown[])
        .map(asRecord)
        .filter((starter): starter is Record<string, unknown> => starter !== undefined)
        .map((starter, index) => ({
          title: asString(starter.title) ?? asString(starter.label) ?? `starter-${index + 1}`,
          prompt: asString(starter.prompt) ?? "",
        }))
    : []

const workflows = (data: unknown) =>
  Array.isArray(asRecord(data)?.workflows)
    ? (asRecord(data)!.workflows as unknown[])
        .map(asRecord)
        .filter((workflow): workflow is Record<string, unknown> => workflow !== undefined)
        .map((workflow, index) => ({
          id: asString(workflow.id) ?? asString(workflow.name) ?? `workflow-${index + 1}`,
          command: asString(workflow.command),
          template: asString(workflow.template),
          output: asString(workflow.output),
          requiredInputs: asStringArray(workflow.required_inputs),
          memoryScope: asString(workflow.memory_scope),
          raw: workflow,
        }))
    : []

const configInstructions = (data: unknown) => [
  ...asStringArray(asRecord(data)?.instructions),
  ...asStringArray(asRecord(data)?.instructionFiles),
]

const configDefaultAgent = (data: unknown) =>
  asString(asRecord(data)?.defaultAgent) ?? asString(asRecord(data)?.default_agent)

const memoryProvider = (data: unknown) => asString(asRecord(asRecord(data)?.memory)?.provider)

const memoryReferences = (text: string) =>
  [
    /\b10xmemory\b/i.test(text) ? "10xmemory" : undefined,
    /\b10xkb\b/i.test(text) || /\b10x-kb\b/i.test(text) ? "10xKB" : undefined,
  ].filter((item): item is string => item !== undefined)

const memoryPersistText = (text: string) => /\b(add|persist|save|store|write|remember)\b/i.test(text)

// ============================================================================
// FILE: explain.ts  (explainGraph + the four modes)
// ============================================================================
type ExplainMode = "summary" | "workflow" | "prompts" | "status"
type ExplainOptions = { mode: ExplainMode; workflowID?: string }

const explainGraph = (graph: ProjectGraph, options: ExplainOptions) => {
  if (options.mode === "workflow") return explainWorkflow(graph, options.workflowID)
  if (options.mode === "prompts") return explainPrompts(graph)
  if (options.mode === "status") return explainStatus(graph)
  return explainSummary(graph)
}

const explainSummary = (graph: ProjectGraph) =>
  [
    `understand summary for ${graph.root}`,
    `${graph.nodes.length} nodes, ${graph.edges.length} edges, ${graph.diagnostics.length} diagnostics`,
    `Node kinds: ${formatCounts(countBy(graph.nodes.map((node) => node.kind)))}`,
    `Edge kinds: ${formatCounts(countBy(graph.edges.map((edge) => edge.kind)))}`,
    `Memory lanes: ${graph.nodes.filter((node) => node.kind === "external").map((node) => node.label).join(", ") || "none"}`,
    `Code graph: ${graph.nodes.some((node) => node.kind === "code_graph") ? "detected" : "not detected"}`,
  ].join("\n")

const explainWorkflow = (graph: ProjectGraph, workflowID?: string) => {
  const workflow = graph.nodes.find(
    (node) => node.kind === "workflow" && (node.label === workflowID || node.id === `workflow:${workflowID}`),
  )
  if (!workflow) return `Workflow ${workflowID ?? "(not specified)"} was not found.`

  return [
    `Workflow ${workflow.label}`,
    ...graph.edges
      .filter((edge) => edge.from === workflow.id)
      .map((edge) => `${edge.kind}: ${describeNode(graph.nodes.find((node) => node.id === edge.to))}`),
  ].join("\n")
}

const explainPrompts = (graph: ProjectGraph) =>
  (["system_prompt", "user_prompt", "command_template", "reference_only"] as PromptRole[])
    .map(
      (role) =>
        `${role}: ${graph.nodes
          .filter((node) => node.promptRole === role)
          .map(describeNode)
          .join(", ") || "none"}`,
    )
    .join("\n")

const explainStatus = (graph: ProjectGraph) =>
  [
    `understand graph status`,
    `Generated: ${graph.generatedAt}`,
    `${graph.diagnostics.length} diagnostics`,
    `Graph path: .openanalyst/understand/project-graph.json`,
    `Meta path: .openanalyst/understand/meta.json`,
  ].join("\n")

const describeNode = (node?: ProjectGraphNode) => {
  const idSuffix = node?.id.slice(node.id.indexOf(":") + 1)
  if (node?.path) return node.path
  if (idSuffix?.includes("/")) return idSuffix
  return node?.label ?? node?.id ?? "missing node"
}

const countBy = <Value extends ProjectNodeKind | EdgeKind>(values: Value[]) =>
  values.reduce((counts, value) => counts.set(value, (counts.get(value) ?? 0) + 1), new Map<Value, number>())

const formatCounts = <Value extends string>(counts: Map<Value, number>) =>
  Array.from(counts)
    .map(([key, count]) => `${key}=${count}`)
    .join(", ") || "none"

// ============================================================================
// FILE: validate.ts  (validateProjectGraph)
// ============================================================================
const promptRoles = new Set<PromptRole>(["system_prompt", "user_prompt", "command_template", "reference_only"])
const externalMemoryKeys = new Set([
  ["raw", "Memory"].join(""),
  ["memory", "Value"].join(""),
  ["memory", "Content"].join(""),
  ["raw", "Memory", "Content"].join(""),
])

const validateProjectGraph = (graph: ProjectGraph): ProjectDiagnostic[] => [
  ...duplicateDiagnostics("duplicate_node_id", graph.nodes.map((node) => node.id)),
  ...duplicateDiagnostics("duplicate_edge_id", graph.edges.map((edge) => edge.id)),
  ...graph.edges
    .filter((edge) => !graph.nodes.some((node) => node.id === edge.from) || !graph.nodes.some((node) => node.id === edge.to))
    .map((edge) => ({
      level: "error" as const,
      code: "edge_target_missing",
      message: `Edge ${edge.id} references a missing node.`,
    })),
  ...graph.nodes
    .filter((node) => node.promptRole !== undefined && !promptRoles.has(node.promptRole))
    .map((node) => ({
      level: "error" as const,
      code: "invalid_prompt_role",
      message: `Node ${node.id} has an invalid prompt role.`,
      path: node.path,
    })),
  ...graph.nodes
    .filter((node) => containsRawMemory(node.metadata))
    .map((node) => ({
      level: "error" as const,
      code: "raw_memory_in_graph",
      message: `Node ${node.id} metadata contains raw external memory content.`,
      path: node.path,
    })),
]

const duplicateDiagnostics = (code: string, values: string[]) =>
  Array.from(values.reduce((counts, value) => counts.set(value, (counts.get(value) ?? 0) + 1), new Map<string, number>()))
    .filter(([, count]) => count > 1)
    .map(([value]) => ({
      level: "error" as const,
      code,
      message: `${value} appears more than once.`,
    }))

const containsRawMemory = (value: unknown): boolean => {
  if (Array.isArray(value)) return value.some(containsRawMemory)
  if (typeof value !== "object" || value === null) return false
  return Object.entries(value).some(([key, child]) => externalMemoryKeys.has(key) || containsRawMemory(child))
}

// ============================================================================
// FILE: storage.ts  (graphPath/metaPath/write/read — Bun → node:fs/promises)
// ============================================================================
type UnderstandMeta = {
  graphVersion: number
  generatedAt: string
  nodeCount: number
  edgeCount: number
  diagnosticCount: number
  source: "10xunderstand"
}

// Output path kept VERBATIM from origin/main — other plugins (crm skill, the
// cross-functional-outreach skill) reference this exact path.
const graphPathFor = (root: string) => path.join(root, ".openanalyst/understand/project-graph.json")
const metaPathFor = (root: string) => path.join(root, ".openanalyst/understand/meta.json")

const metaForGraph = (graph: ProjectGraph): UnderstandMeta => ({
  graphVersion: graph.version,
  generatedAt: graph.generatedAt,
  nodeCount: graph.nodes.length,
  edgeCount: graph.edges.length,
  diagnosticCount: graph.diagnostics.length,
  source: "10xunderstand",
})

// PORT: Bun.write → mkdir(recursive) + writeFile. validateProjectGraph still
// guards the write: a corrupt graph (dup ids, dangling edges, invalid prompt
// role, raw-memory-in-metadata) THROWS instead of writing — the scan handler
// catches the throw and returns { ok:false, error } rather than a bad graph.
const writeUnderstandGraph = async (root: string, graph: ProjectGraph) => {
  const validation = validateProjectGraph(graph)
  if (validation.length > 0) {
    throw new Error(`understand graph validation failed:\n${validation.map((item) => item.message).join("\n")}`)
  }
  await mkdir(path.dirname(graphPathFor(root)), { recursive: true })
  await writeFile(graphPathFor(root), `${JSON.stringify(graph, null, 2)}\n`, "utf8")
  await writeFile(metaPathFor(root), `${JSON.stringify(metaForGraph(graph), null, 2)}\n`, "utf8")
}

// PORT: Bun.file().json().catch() → readFile + JSON.parse in try/catch → undefined.
const readJsonFileOrUndefined = async <T>(file: string): Promise<T | undefined> => {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T
  } catch {
    return undefined
  }
}

const readUnderstandGraph = async (root: string) => ({
  graph: await readJsonFileOrUndefined<ProjectGraph>(graphPathFor(root)),
  meta: await readJsonFileOrUndefined<UnderstandMeta>(metaPathFor(root)),
})

// ============================================================================
// THE FOUR NAMED EXPORTS — the app# targets the thin tools/*.md bind to.
// (mirrors origin/main index.ts orchestration, split into cohesive handlers)
// ============================================================================

// scan — full pipeline: detect → scan → assemble → validate → write. The
// plugin's primary action. Returns the saved summary for immediate UI feedback.
export async function scan(inputs: Record<string, unknown> = {}) {
  const root = projectRoot(inputs)
  try {
    const graph = assembleProjectGraph(await scanProject(root))
    await writeUnderstandGraph(root, graph) // throws on validation errors
    const nodeKinds = formatCounts(countBy(graph.nodes.map((n) => n.kind)))
    const edgeKinds = formatCounts(countBy(graph.edges.map((e) => e.kind)))
    return {
      ok: true,
      root,
      graphPath: graphPathFor(root),
      metaPath: metaPathFor(root),
      nodeCount: graph.nodes.length,
      edgeCount: graph.edges.length,
      diagnosticCount: graph.diagnostics.length,
      generatedAt: graph.generatedAt,
      nodeKinds,
      edgeKinds,
      message: `understand graph saved to .openanalyst/understand/project-graph.json with ${graph.nodes.length} nodes and ${graph.edges.length} edges.`,
    }
  } catch (error) {
    return { ok: false, root, error: error instanceof Error ? error.message : String(error) }
  }
}

// explain — read the saved graph (scan-fallback if absent) and produce a human
// explanation in one of four modes. Mirrors index.ts's read branch.
export async function explain(inputs: Record<string, unknown> = {}) {
  const root = projectRoot(inputs)
  const mode = (typeof inputs.mode === "string" ? inputs.mode : "summary") as ExplainMode
  const workflowID = typeof inputs.workflowID === "string" ? inputs.workflowID : undefined
  try {
    const saved = await readUnderstandGraph(root)
    const source: "graph" | "scan-fallback" = saved.graph ? "graph" : "scan-fallback"
    const graph = saved.graph ?? assembleProjectGraph(await scanProject(root))
    const text = explainGraph(graph, { mode, workflowID })
    return { ok: true, mode, text, source }
  } catch (error) {
    return { ok: false, mode, error: error instanceof Error ? error.message : String(error) }
  }
}

// summary — thin view-binding wrapper over explain({mode:'summary'}). Returns the
// structured counts the account/summary view binds to. Reads the saved graph or
// scan-falls-back.
export async function summary(inputs: Record<string, unknown> = {}) {
  const root = projectRoot(inputs)
  const saved = await readUnderstandGraph(root)
  const graph = saved.graph ?? assembleProjectGraph(await scanProject(root))
  const memoryLanes = graph.nodes
    .filter((node) => node.kind === "external")
    .map((node) => node.label)
    .join(", ")
  return {
    generatedAt: graph.generatedAt,
    nodeCount: graph.nodes.length,
    edgeCount: graph.edges.length,
    diagnosticCount: graph.diagnostics.length,
    codeGraph: graph.nodes.some((node) => node.kind === "code_graph") ? "detected" : "not detected",
    memoryLanes: memoryLanes || "none",
    root,
  }
}

// get — return the raw saved ProjectGraph JSON (+ meta) from disk without
// re-scanning. Maps to origin/main storage.readUnderstandGraph. Returns
// { graph: undefined } if never scanned so the caller can prompt a scan.
export async function get(inputs: Record<string, unknown> = {}) {
  const root = projectRoot(inputs)
  const { graph, meta } = await readUnderstandGraph(root)
  return { ok: true, root, graph, meta }
}
