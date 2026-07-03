import { Database } from "bun:sqlite"
import path from "node:path"
import { fail, ok, type BotResult } from "../lib/whatsapp-agent-runtime"

type Input = {
  projectDir: string
  query: string
  limit?: number
}

export default async function run(input: Input): Promise<BotResult> {
  const dbPath = path.join(input.projectDir, ".openanalyst", "plugins", "whatsapp", "db", "whatsapp.sqlite")
  const limit = Math.max(1, Math.min(Number(input.limit ?? 20), 100))

  try {
    const db = new Database(dbPath, { readonly: true })
    const like = `%${input.query.trim()}%`
    const contacts = db
      .query("SELECT id, phone, name, push_name, display_name FROM whatsapp_contacts WHERE id LIKE ? OR phone LIKE ? OR name LIKE ? OR push_name LIKE ? OR display_name LIKE ? LIMIT ?")
      .all(like, like, like, like, like, limit)
    const chats = db
      .query("SELECT id, name, type, last_message_at, last_message_preview FROM whatsapp_chats WHERE id LIKE ? OR name LIKE ? LIMIT ?")
      .all(like, like, limit)
    db.close()
    return ok(`Found ${contacts.length} contacts and ${chats.length} chats.`, { contacts, chats })
  } catch (error) {
    return fail("Could not query WhatsApp SQLite cache.", error)
  }
}
