// crm.context — read the CRM's OWN project-scoped context snapshot from the
// shared plugin store (the mirror saveStore writes on every change). Project root
// comes from the engine handshake (inputs.root || $OPENANALYST_PROJECT_DIR).
// READ-ONLY: never writes; prefer live SQLite state through `crm.view`.

// OA-03 runtime note: this reads a compact legacy mirror. Prefer `crm.view` for
// live SQLite CRM state.

import { readPluginContext } from "./plugin-store.ts"

export default async function run(inputs: { root?: string } = {}) {
  return readPluginContext({ pluginId: "crm", inputs })
}
