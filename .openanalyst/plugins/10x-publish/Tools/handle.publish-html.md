---
name: handle.publish_html
whenToUse: When the user clicks Publish on the canvas to push edited HTML live to the project-bound handle as a home deploy, existing page update, or new slug/page.
binding: http
target: POST /v2/handles/:handle/publish
inputs: [handle:string:required, html:string:required]
returns: json
---
Publish the canvas's HTML live to the Product Suite handle bound to the active project.

1. `handle` is the project-bound handle; `html` is the current canvas document.
2. Omit `pageSlug` for the home site. Pass `pageSlug` to create/update that page and publish it.
3. The engine discovers the handle MCP catalog and prefers `site_deploy_multifile`, then `site_deploy_inline`, then page create/update/publish tools.
4. Asset upload and multi-site/multi-destination flows are available through the live MCP catalog when those exact tools are present.
5. On success, the live page/site and account view reflect the change.

(The exact route may be adjusted to the live publish endpoint; the canvas Publish
button calls this tool with the current HTML.)
