// crm.read_plugin_context — the GENERIC cross-plugin read. Given a `pluginId`,
// return that plugin's project-scoped context (its mirrored snapshot + stored
// keys) so the main chat or this app can reference another plugin's state on
// demand. READ-ONLY and resilient: an unknown/empty target returns found:false,
// never throws. Project root comes from the engine handshake.

import { readPluginContext } from "./plugin-store.ts"

export default async function run(inputs: { pluginId?: string; root?: string; limit?: number } = {}) {
  const pluginId = String(inputs?.pluginId ?? "").trim()
  if (!pluginId) {
    return { ok: false, error: "pluginId is required (the plugin whose stored context to read, e.g. \"crm\")." }
  }
  return readPluginContext({ pluginId, inputs, limit: inputs?.limit })
}
