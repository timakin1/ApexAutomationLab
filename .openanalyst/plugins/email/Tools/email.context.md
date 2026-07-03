---
name: email.context
whenToUse: When another app or the main chat needs the email app's current project context (its selected campaign and local UI state) without loading the full app. Returns the snapshot the email app mirrors to the project-scoped store.
binding: script
target: app#context
inputs: [root:string]
returns: json
---
Read the email app's own project-scoped context snapshot (read-only).

1. Runs `scripts/app.ts` export `context`, reading the email mirror from `<projectRoot>/.openanalyst/plugin-store/email.db` (project root resolves from the engine handshake, or pass `root`).
2. Returns `{ ok, pluginId, found, engine, snapshot, snapshotAt, keys }`. `snapshot` carries `{ selectedCampaignId, version }`.
3. `output/email/state/ui.json` remains the source of truth; this is a fast, cross-plugin-readable mirror. If `found:false`, toggle a campaign with `email.open_campaign` first (the mirror is written on save).
