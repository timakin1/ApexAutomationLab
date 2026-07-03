# 10X Publish Plugin Folder

This is the package-owned source for the **10X Publish / 10X Handle** reference
plugin app. The runtime id is `10x-publish`; installing it into a project copies
this folder to:

```text
.openanalyst/plugins/10x-publish/
```

The plugin is expressed as files. The OpenAnalyst engine owns discovery,
credential/context delivery, durable app folders, and execution through generic
tools.

| Folder | What it declares |
| --- | --- |
| `manifest.json` | id, app metadata, bundle shape, Product Suite runtime expectation, shell contract, and component-pool IDs |
| `Agents/*.md` | agent definitions for onboarding, publishing, and redesigning |
| `Skills/*.md` | working instructions for handle onboarding and automation creation |
| `Tools/*.md` | tool declarations: name, whenToUse, binding, target, inputs, and agent instructions |
| `MCP/*.md` | the per-handle Product Suite MCP connector, filled from the Product Suite handle bound to the active project |
| `Schedule/*.md` | cron declarations such as page refresh |
| `Views/*.json` | account and Canvas view declarations |
| `Scripts/*` | plugin-local executable helpers for `binding: script` tools |
| `Resources/*` | static references/assets the file-driven app owns |
| `Migrations/*.sql` | workspace database migrations mirrored by the packaged TypeScript plugin |
| `Context/`, `Knowledge/`, `Memory/`, `Learnings/` | durable project-local folders created and owned by the engine |

Tools are declarations the engine reads before choosing core execution:

- `http` / `mcp` -> endpoint or MCP calls
- `script` -> plugin-local script execution
- `compose` -> isolated Canvas composition for this plugin
- `memory` -> engine-owned plugin memory
- `reference` -> referenced plugin context

10X Publish does not implement its own credential save flow. Product Suite
Settings binds one handle to the opened project, and Publish uses only that
project-bound handle for pages, sites, Canvas preview, MCP tool discovery, and
publish actions. The model must not invent plugin tool names; for live
10X work, discover the real MCP capability list for `https://{handle}.mcp.10x.in/mcp`
and call only a returned tool/schema through the engine path or a declared
script.

See `packages/plugin/src/plugin-folder.ts` for the loaded folder format and
`docs/developer/plugin-app-template-v2.md` for the current app-shell contract.
