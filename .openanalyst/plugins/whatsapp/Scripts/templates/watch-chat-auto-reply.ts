import { Database } from "bun:sqlite"
import path from "node:path"
import { sendText } from "../app"
import { fail, ok, type BotResult } from "../lib/whatsapp-agent-runtime"

type Input = {
  projectDir: string
  botId: string
  chatId: string
  draftText?: string
  since?: number
  dryRun?: boolean
  confirmed?: boolean
}

export default async function run(input: Input): Promise<BotResult> {
  const dbPath = path.join(input.projectDir, ".openanalyst", "plugins", "whatsapp", "db", "whatsapp.sqlite")

  try {
    const db = new Database(dbPath)
    const rule = db
      .query("SELECT id, enabled, handoff_mode, response_policy FROM whatsapp_bot_watch_rules WHERE bot_id = ? AND chat_id = ? LIMIT 1")
      .get(input.botId, input.chatId) as { id: string; enabled: number; handoff_mode: string; response_policy: string } | undefined
    if (!rule || !rule.enabled) {
      db.close()
      return fail("No enabled watch rule exists for this bot and chat.", "watch_rule_disabled")
    }

    const messages = db
      .query("SELECT id, body, timestamp, direction FROM whatsapp_messages WHERE chat_id = ? AND direction = 'received' AND timestamp > ? ORDER BY timestamp DESC LIMIT 10")
      .all(input.chatId, Number(input.since ?? 0))
    const now = Date.now()
    db
      .query("INSERT INTO whatsapp_automation_runs (id, bot_id, status, intent, target_json, result_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(`run-${crypto.randomUUID()}`, input.botId, "observed", "watch-chat", JSON.stringify({ chatId: input.chatId }), JSON.stringify({ messages }), now, now)
    db.close()

    if (!input.draftText || input.dryRun) return ok(`Observed ${messages.length} new candidate messages.`, { messages })
    if (rule.response_policy === "require_confirmation" && !input.confirmed)
      return fail("Confirmation required before auto-reply sends a WhatsApp message.", "confirmation_required")

    const result = await sendText({
      projectDirectory: input.projectDir,
      autoStart: true,
      phoneOrChatId: input.chatId,
      text: input.draftText,
    })
    if (!result.ok) return fail("Auto-reply send failed.", result.error)
    return ok("Auto-reply sent.", result.data)
  } catch (error) {
    return fail("Could not run WhatsApp chat watcher.", error)
  }
}
