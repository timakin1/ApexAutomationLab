---
name: handle.upload_asset
whenToUse: Host an image/asset publicly on the project-bound handle and get back a public CDN URL, e.g. to turn a generated ad creative into a Meta-fetchable image URL for meta_ads.create_ad.
binding: http
target: POST /v2/handles/:handle/assets
inputs: [handle:string:required, sourceUrl:string, data:string, filename:string, contentType:string]
returns: json
---
Upload/host an asset and return its public URL.

- Pass `sourceUrl` to copy an existing image, or `data` (base64) plus `filename`/`contentType` to upload raw bytes.
- Returns `{ ok, url }` and also tolerates `publicUrl`/`href`.
- Resolve `handle` from Product Suite Settings for the active project; do not fall back to another account handle.
- Discover the live MCP catalog first and use the exact asset/file upload tool schema it exposes; only fall back to the compatibility HTTP shape when the catalog has no upload tool.
- Feed the returned `url` into downstream tools such as `meta_ads.create_ad` as `imageUrl`.

The exact route may be adjusted to the live assets endpoint; it follows the same
`/v2/handles/:handle/...` pattern and central Product Suite runtime context as
the other handle tools.
