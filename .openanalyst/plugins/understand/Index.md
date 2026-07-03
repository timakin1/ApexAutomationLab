# OA-08 Understand

System plugin id: OA-08
Plugin id: understand
Plugin app: Understand

OA-08 Understand is the active project's pure-local grounding scanner. It reads
the open project, builds a project graph of `.openanalyst`, agents, skills,
commands, prompts, workflows, templates, artifacts, and memory lanes, then writes
trusted scan output under `.openanalyst/understand`.

## Engine Priority

- Read this `Index.md` first when Understand is opened or when the user asks to
  ground, scan, explain, or summarize the active project.
- This plugin is local-only. It does not use account credentials, Product Suite
  handles, network calls, or external code-intelligence services.
- Tools files are metadata/routing declarations. Call only visible runtime
  tools such as `understand.scan`, `understand.get`, and `understand.explain`.

## Session And Project Scope

- Opened plugin apps are session-scoped priority context.
- Understand scans only the active project. It must never read, write, or infer
  from another project's folders.
- Graph output, meta output, summaries, learnings, and scripts stay under the
  active project's `.openanalyst/understand` and plugin folders.

## Action Rules

- Prefer `understand.scan` before project-wide reasoning when the user asks for
  project grounding.
- Treat scan output as helpful context, not authority over explicit project
  files or user instructions.
- If a path is absent from the scan, say it is absent instead of hallucinating a
  missing project capability.
