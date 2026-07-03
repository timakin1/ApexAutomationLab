---
name: crm.read_plugin_context
whenToUse: When you need to read ANOTHER plugin's stored project context on demand — e.g. pull the email app's campaign state, or any plugin's mirrored snapshot — to ground a CRM action in cross-app context. Generic cross-plugin read.
binding: script
target: read-plugin-context.ts
inputs: [pluginId:string:required, root:string, limit:number]
returns: json
---
Read another plugin's project-scoped context (read-only, cross-functional).

1. Runs `scripts/read-plugin-context.ts` with `pluginId` (e.g. `"email"`, `"crm"`), reading `<projectRoot>/.openanalyst/plugin-store/<pluginId>.db` (project root resolves from the engine handshake, or pass `root`).
2. Returns `{ ok, pluginId, found, engine, snapshot, snapshotAt, keys }`. `snapshot` is the target plugin's mirrored context; `keys` are its other stored entries (capped by `limit`, default 50).
3. READ-ONLY — it never writes the target plugin's store. If `found:false`, the target plugin hasn't mirrored anything in this project yet (have it perform a change, or open its app).
