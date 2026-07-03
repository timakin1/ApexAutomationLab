---
name: handle.list_sites
whenToUse: When the user opens the Sites view or asks what sites are live/deployed on the project-bound handle. Lists every site deployment with its status, type, live URL, and whether it is the active deployment.
binding: http
target: GET /v2/handles/:handle/sites
inputs: [handle:string:required]
returns: json
---
List the live SITE DEPLOYMENTS on the Product Suite handle bound to the active project (distinct from declarative pages).

1. Resolve `handle` from Product Suite Settings for the active project; do not fall back to another account handle.
2. The engine routes this to the handle MCP `site_list_deployments`; it returns `{ sites: [{ id, status, type, isActive, liveUrl, expiresAt, createdAt }] }`.
3. Render the sites in their own section of the Sites view (the active deployment is the live one).
