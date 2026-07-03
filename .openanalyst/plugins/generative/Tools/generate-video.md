---
name: video_job_contract
whenToUse: Metadata for creating video jobs through the Generative Studio runtime when video generation is available.
binding: metadata
target: /api/v1/generative/jobs
inputs: [prompt:string:required, collection:string, count:number, variants:number, aspectRatio:string, duration:string, resolution:string, temperature:number, seed:number, negativePrompt:string, referenceUrls:array, firstFrameUrl:string, lastFrameUrl:string, cameraStyle:string, motionStrength:number, assetIDs:array]
returns: json
---

This file is capability metadata, not a callable tool. It should guide the engine to the Generative Studio runtime adapter, not teach the model a new tool name.

For normal OpenAnalyst-V1 video work, use the Generative Studio runtime path that is available in the active project/session. Submit and poll through the engine/runtime adapter, store outputs under `output/generative/`, update the Library/preview, and return playable video media inline in chat.

If the user explicitly asks for Higgsfield or uses a Higgsfield workflow/button, this file is not the route. Use only real live Higgsfield MCP tools exposed in the active session/tool schema and render the returned video media inline.

Do not use Product Suite handle MCP tools or invented plugin helper names for generation.
