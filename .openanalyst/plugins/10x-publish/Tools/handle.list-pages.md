---
name: handle.list_pages
whenToUse: When the user opens the account view or asks what pages exist on the project-bound handle. Lists every page with its status and live URL.
binding: http
target: GET /v2/handles/:handle/pages
inputs: [handle:string:required]
returns: json
---
List the pages on the Product Suite handle bound to the active project.

1. Resolve `handle` from Product Suite Settings for the active project; do not fall back to another account handle.
2. Call the route; it returns `{ pages: [{ id, title, slug, status, liveUrl, updatedAt }] }`.
3. Render the page list for that one handle.
