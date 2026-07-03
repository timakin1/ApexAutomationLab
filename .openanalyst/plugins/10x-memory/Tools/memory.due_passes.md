---
name: memory.due_passes
whenToUse: At the start of a session, or when checking memory maintenance, to see which scheduled reflective passes are due (consolidation, learning, insights) so you can dispatch the matching agent. Reading clears the due list so each pass runs once per cadence.
binding: script
target: scheduled-passes#due
returns: json
---
Return the reflective passes the Reflective Memory Maintenance schedule has marked due, each paired with the agent to run for it (Memory Consolidator / Learning Agent / Insights Analyst). Reading clears the due list. For each returned pass, dispatch the matching agent via the task tool (in the background if you don't need the result inline) so the maintenance happens without filling the main context.
