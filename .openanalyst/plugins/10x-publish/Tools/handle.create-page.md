---
name: handle.create_page
whenToUse: When the user asks to create a new page on the project-bound handle from a brief, a title, or generated HTML.
binding: http
target: POST /v2/handles/:handle/pages
inputs: [handle:string:required, title:string:required, html:string, slug:string]
returns: json
---
Create a new page on the Product Suite handle bound to the active project.

1. If the user gave only a brief, generate single-file static HTML first (see the design skills/rules) and pass it as `html`.
2. Resolve `handle` from Product Suite Settings for the active project; do not fall back to another account handle.
3. Call the route with `{ title, slug?, html? }`. It returns the created `{ id, slug, status: "draft", liveUrl }`.
4. A new page starts as a draft; use handle.publish to make it live.
