import { fail, ok, type BotResult, type LiveRuntime } from "../lib/whatsapp-agent-runtime"

type Input = {
  chatName: string
  message?: string
  confirmed?: boolean
}

export default async function run(input: Input, live: LiveRuntime): Promise<BotResult> {
  const firstFrame = await live.observe()
  if (!firstFrame.width || !firstFrame.height) return fail("Live WhatsApp frame is unavailable.", "no_frame")

  await live.act({ type: "key", key: "Control+K" })
  await live.act({ type: "type", text: input.chatName })
  await live.act({ type: "key", key: "Enter" })

  const opened = await live.observe()
  if (!opened.width || !opened.height) return fail("Could not verify chat after search.", "no_verify_frame")

  if (!input.message) return ok("Chat opened or search action completed.")
  if (!input.confirmed) return fail("Confirmation required before typing or sending a WhatsApp message.", "confirmation_required")

  await live.act({ type: "type", text: input.message })
  await live.act({ type: "key", key: "Enter" })
  return ok("Live WhatsApp action completed.")
}
