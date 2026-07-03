---
name: handle.publish
whenToUse: When the user wants to push a page, edited HTML, home site, multifile site, or new slug live on the project-bound handle. Use after creating or editing a page on the canvas.
binding: mcp
target: tenx.publish
inputs: [handle:string:required, pageId:string:required, html:string]
returns: json
---
Publish content live to the project's handle via the per-handle MCP. The login JWT discovers handles; live MCP publish uses the saved handle PAT when required.

1. If the user edited HTML on the canvas, pass the latest `html` so the live page matches the canvas.
2. Resolve `handle` from Product Suite Settings for the active project; do not fall back to another account handle.
3. Discover the real MCP publish tool/schema first. Use `site_deploy_multifile` for full sites with local assets, `site_deploy_inline` for one-file HTML, `page_create`/`page_update`/`page_publish` for named slugs, and the exact multi-site/multi-destination tool only when the live catalog exposes one.
4. For a new slug, create or update the page before publishing it. For the home site, omit the slug and deploy the root site.
5. Show a "making it live" spinner; on success the page/site `status` becomes `live` and `liveUrl` resolves to `https://<handle>.10x.in/<slug>`.
6. Refresh the account view so the card and pages table reflect the new live state.
