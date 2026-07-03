# Marketing Calendar

A file-defined default plugin. Plan campaigns across a marketing calendar —
channels, audiences, offers, and timing in one place.

- **Account** — status KPIs (planned, in progress, published, this month) + the schedule.
- **Calendar** — a data-driven master→detail list (`marketing.list_entries` → `marketing.get_entry`).
- **Calendar canvas** — an LLM-authored HTML view composed via `marketing.compose_calendar`.

Entries live in the workspace; no external connection is required.
Authoring is files only — no TypeScript. See `docs/AUTHORING.md`.
