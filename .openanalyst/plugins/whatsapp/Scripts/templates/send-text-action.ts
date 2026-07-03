import { connectionStatus, sendText } from "../app"
import { fail, ok, type BotResult } from "../lib/whatsapp-agent-runtime"

type Input = {
  projectDir: string
  phoneOrChatId: string
  text: string
  sessionId?: string
  confirmed?: boolean
}

export default async function run(input: Input): Promise<BotResult> {
  if (!input.confirmed) return fail("Confirmation required before sending WhatsApp text.", "confirmation_required")

  const status = await connectionStatus({ projectDirectory: input.projectDir, autoStart: true })
  if (!status.canSendMessages) return fail("WhatsApp is not ready to send messages.", status.error || "not_ready")

  const result = await sendText({
    projectDirectory: input.projectDir,
    autoStart: true,
    phoneOrChatId: input.phoneOrChatId,
    text: input.text,
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
  })
  if (!result.ok) return fail("WhatsApp text send failed.", result.error)
  return ok("WhatsApp text sent.", result.data)
}
