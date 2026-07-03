---
name: handle.delete_page
whenToUse: When the user explicitly asks to delete a page from the project-bound handle. Confirm before deleting a live page.
binding: http
target: DELETE /v2/handles/:handle/pages/:pageId
inputs: [handle:string:required, pageId:string:required]
returns: json
---
Delete a page from the Product Suite handle bound to the active project.

1. If the page is `live`, confirm with the user first; deletion takes it off the public site.
2. Resolve `handle` from Product Suite Settings for the active project; do not fall back to another account handle.
3. Call the route. On success the page is removed.
4. Refresh the account view.
