---
name: image_job_contract
whenToUse: Metadata for creating image jobs through the OpenAnalyst Jobs API-backed Generative Studio runtime.
binding: metadata
target: /api/v1/generative/jobs
inputs: [prompt:string:required, collection:string, count:number, variants:number, aspectRatio:string, size:string, images:number, temperature:number, seed:number, negativePrompt:string, referenceImageUrls:array, assetIDs:array]
returns: json
---

This file is capability metadata, not a callable tool. It should guide the engine to the Generative Studio runtime adapter, not teach the model a new tool name.

For image work, prepare core generation arguments with the prompt, settings, and uploaded reference assets when present. The runtime adapter owns the backend model key, submits/polls the OpenAnalyst Jobs API with the OpenAnalyst app session, stores outputs under `output/generative/`, updates the Library/preview, and returns media for inline chat rendering.

Do not use Product Suite handle MCP tools or invented plugin helper names for generation.
