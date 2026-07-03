---
name: email.read_plugin_context
whenToUse: When you need to read ANOTHER plugin's stored project context to tailor an email action — e.g. pull the CRM's active project / pipeline snapshot to ground a campaign. Generic cross-plugin read.
binding: script
target: app#readPluginContext
inputs: [pluginId:string:required, root:string, limit:number]
returns: json
---
Read another plugin's project-scoped context (read-only, cross-functional).

1. Runs `scripts/app.ts` export `readPluginContext` with `pluginId` (e.g. `"crm"`), reading `<projectRoot>/.openanalyst/plugin-store/<pluginId>.db` (project root resolves from the engine handshake, or pass `root`).
2. Returns `{ ok, pluginId, found, engine, snapshot, snapshotAt, keys }`. `snapshot` is the target plugin's mirrored context; `keys` are its other stored entries (capped by `limit`, default 50).
3. READ-ONLY — never writes the target plugin's store. Use the CRM snapshot (`activeProjectName`, `counts`, `pipelineValue`) to decide audience/tone for a campaign.
