---
name: handle.preview
whenToUse: When the user wants to open a page in the canvas to view or edit its live HTML before publishing.
binding: http
target: GET /v2/handles/:handle/pages/:pageId/content
inputs: [handle:string:required, pageId:string:required]
returns: json
---
Load a page's current HTML for the canvas.

1. Resolve `handle` from Product Suite Settings for the active project; do not fall back to another account handle.
2. Call the route; it returns `{ html, liveUrl, status }`.
3. Open the HTML in the canvas (the editing surface). Edits apply to the canvas first, not the live site.
4. Use handle.publish to push the edited HTML live.
