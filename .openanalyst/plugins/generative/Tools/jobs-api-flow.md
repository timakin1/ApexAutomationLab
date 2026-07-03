---
name: jobs_api_flow
whenToUse: Metadata for submitting, polling, storing, and rendering Generative Studio jobs through the OpenAnalyst runtime adapter.
binding: metadata
target: /api/v1/generative/jobs
inputs: [prompt:string:required, studio:string, mode:string, params:object, assets:array]
returns: json
---

This is capability metadata, not a callable tool name. Do not copy the file name, metadata name, or target into a model tool call.

The engine/runtime adapter owns the real execution path:

- Use the OpenAnalyst app session JWT, not a Product Suite PAT or provider key.
- Upload reference assets to `/api/v1/generative/assets` when needed.
- Submit jobs to `/api/v1/generative/jobs`.
- Poll `/api/v1/generative/jobs/{request_id}` until terminal state.
- Save/register outputs under `output/generative/` and the Generative Studio SQLite store.
- Render returned images/videos inline in chat and update the Library/preview when the plugin app is open.

Never use Product Suite handle MCP tools such as `10x-*` for generation.
