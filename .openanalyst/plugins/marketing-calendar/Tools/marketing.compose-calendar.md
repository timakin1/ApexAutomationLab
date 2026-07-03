---
name: marketing.compose_calendar
whenToUse: When the user asks to build, refresh, or redesign the marketing calendar view/canvas (e.g. "show me next month's plan" or "build a marketing calendar").
binding: compose
target: marketing-calendar-dashboard
inputs: [intent:string:required]
returns: json
---
Compose the Marketing Calendar canvas from the global component pool.

1. Gather context: calendar summary (marketing.summary) and entries (marketing.list_entries) for the window.
2. Compose using the component IDs declared in the manifest — KPI stats for planned/in-progress/published, a status chip per entry, result cards for the upcoming campaigns ordered by start date.
3. ISOLATED: this writes ONLY the Marketing Calendar canvas. It never modifies another plugin's canvas.
