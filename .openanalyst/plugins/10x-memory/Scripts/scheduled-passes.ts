// scheduled-passes.ts — deterministic trigger state for the reflective memory
// passes (dream/consolidation, learning, insights).
//
// The plugin cron fires a DETERMINISTIC tool outside any chat session, but the
// passes themselves are agent-reasoning. So this script does only the cheap,
// deterministic half: on its cadence it MARKS which passes are due (`tick`), and
// the agent reads + clears them on the next session (`due`) to dispatch the
// matching agent (Memory Consolidator / Learning Agent / Insights Analyst).
//
// State lives in the plugin's persistent output dir so it survives restarts.

import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

type PassId = "consolidation" | "learning" | "insights"

// How often each pass becomes due, in milliseconds.
const CADENCE_MS: Record<PassId, number> = {
  consolidation: 24 * 60 * 60 * 1000, // daily
  learning: 24 * 60 * 60 * 1000, // daily
  insights: 7 * 24 * 60 * 60 * 1000, // weekly
}

const AGENT_FOR: Record<PassId, string> = {
  consolidation: "Memory Consolidator",
  learning: "Learning Agent",
  insights: "Insights Analyst",
}

type State = { lastMarked: Partial<Record<PassId, number>>; due: PassId[] }

const stateFile = (outputDir: string) => path.join(outputDir, "scheduled-passes.json")

async function readState(outputDir: string): Promise<State> {
  try {
    const parsed = JSON.parse(await readFile(stateFile(outputDir), "utf8")) as Partial<State>
    return { lastMarked: parsed.lastMarked ?? {}, due: Array.isArray(parsed.due) ? parsed.due : [] }
  } catch {
    return { lastMarked: {}, due: [] }
  }
}

async function writeState(outputDir: string, state: State): Promise<void> {
  await mkdir(outputDir, { recursive: true })
  await writeFile(stateFile(outputDir), JSON.stringify(state, null, 2), "utf8")
}

// Fired by the memory-maintenance schedule. Marks each pass due once its cadence
// has elapsed since it was last marked. Side-effect only — never runs the pass.
export async function tick(input: { outputDir: string; now?: number }) {
  const outputDir = String(input.outputDir)
  const now = typeof input.now === "number" ? input.now : Date.now()
  const state = await readState(outputDir)
  const due = new Set<PassId>(state.due)
  for (const pass of Object.keys(CADENCE_MS) as PassId[]) {
    const last = state.lastMarked[pass] ?? 0
    if (now - last >= CADENCE_MS[pass]) {
      due.add(pass)
      state.lastMarked[pass] = now
    }
  }
  state.due = [...due]
  await writeState(outputDir, state)
  return { ok: true, due: state.due }
}

// Read the passes the schedule has marked due (and, by default, clear them) so the
// agent can dispatch the matching agent once per cadence.
export async function due(input: { outputDir: string; clear?: boolean }) {
  const outputDir = String(input.outputDir)
  const state = await readState(outputDir)
  const pending = state.due
  if (input.clear !== false) {
    state.due = []
    await writeState(outputDir, state)
  }
  return { ok: true, due: pending, dispatch: pending.map((pass) => ({ pass, agent: AGENT_FOR[pass] })) }
}
