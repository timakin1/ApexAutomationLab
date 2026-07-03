export type BotResult<T = unknown> =
  | { ok: true; summary: string; data?: T }
  | { ok: false; summary: string; error: string; data?: T }

export type LivePoint = { x: number; y: number }

export type LiveAction =
  | { type: "click"; point: LivePoint }
  | { type: "type"; text: string }
  | { type: "key"; key: string }
  | { type: "scroll"; deltaX?: number; deltaY?: number; point?: LivePoint }
  | { type: "wait"; ms: number }

export type LiveFrame = {
  width: number
  height: number
  imageBase64?: string
  state?: Record<string, unknown>
}

export type LiveRuntime = {
  observe: () => Promise<LiveFrame>
  act: (action: LiveAction) => Promise<BotResult>
}

export type WhatsAppDbPaths = {
  projectDir: string
  pluginDir: string
  dbPath: string
  outputDir: string
}

export function ok<T>(summary: string, data?: T): BotResult<T> {
  return data === undefined ? { ok: true, summary } : { ok: true, summary, data }
}

export function fail(summary: string, error: unknown): BotResult {
  return { ok: false, summary, error: error instanceof Error ? error.message : String(error) }
}

export function normalizeChatId(value: string) {
  return value.trim().replace(/@(c\.us|s\.whatsapp\.net|lid|g\.us)$/i, "")
}
