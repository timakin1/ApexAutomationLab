---
name: dashboard.list_artifacts
whenToUse: When the user wants to see, browse, or open produced Canvas artifacts across plugin apps under output/<id>/.
binding: script
target: app#listArtifacts
returns: json
---
List viewable artifacts produced by plugin apps in this project.

1. Scans `{project}/output/<pluginId>/` for renderable files: HTML, PDF, Markdown, text, CSV, and images.
2. Returns `{ pluginId, title, path, type, bytes, modified }` items, newest first.
3. Read-only. Runtime data (`state/`, `db/`) is skipped.
4. App context layers (`context/`, `knowledge/`, `memory/`, `learnings/`) live in each plugin folder and never appear here.
