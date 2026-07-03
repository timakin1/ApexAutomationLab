---
name: memory.schedule_tick
whenToUse: Internal — fired by the Reflective Memory Maintenance schedule to mark which reflective passes (consolidation, learning, insights) are due on their cadence. Not called directly by the agent.
binding: script
target: scheduled-passes#tick
returns: json
---
Mark the reflective memory passes due on their cadence — consolidation and learning daily, insights weekly. Deterministic and side-effect only: it never runs a pass. The agent runs the actual reasoning pass when it reads `memory.due_passes` on the next session and dispatches the matching agent.
