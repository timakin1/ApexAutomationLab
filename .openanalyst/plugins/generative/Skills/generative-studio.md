---
id: generative-studio
name: Generative Studio
whenToUse: When the user wants to generate, preview, poll, organize, reuse, animate, or export creative media using Generative Studio.
componentIds: [media.gallery, media.preview, visual.pipeline]
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, engine/runtime capabilities, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- For normal image/video generation in chat, use the core `generate_image` or `generate_video` tool when visible. Do not call or mention hidden dotted plugin hook names or command-shaped plugin helpers.
- Keep definitions and reusable scripts in `.openanalyst/plugins/generative`. Write generated media, uploads, cache files, Library folders, and runtime state under `output/generative/` or the workspace SQLite store; never put generated output in the plugin definition folder.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, app tab, runtime adapter, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.
- Never use Product Suite handle MCP tools (`10x-*`) for Generative Studio image/video generation. They belong to handle/account/publishing workflows, not the OpenAnalyst Jobs API.
- Higgsfield is separate from OpenAnalyst Jobs API. When the user explicitly asks for Higgsfield or uses the Higgsfield tab/workflow, call only real live Higgsfield MCP tools exposed in the current session/tool schema (`higgsfield_*`). If those tools are absent, say the Higgsfield account/tool is not connected.

Read `Index.md` first. Generative Studio is a workspace-local creative production app, not a bundle of prose-created tools.

Use this order:

1. Convert the user's creative request into core generation arguments: prompt, studio mode, optional settings, collection context, and owned reference assets. The runtime owns the backend job id and model key.
2. If references are local files, upload them through the OpenAnalyst asset route first and pass the returned URLs/assets into the job request. Do not pass arbitrary local paths as remote reference URLs.
3. Use the core generation tool so the engine/runtime adapter can submit `POST /api/v1/generative/jobs` with the OpenAnalyst app JWT, then poll `GET /api/v1/generative/jobs/{request_id}` until a terminal state. Do not report completion before polling confirms it.
4. Render returned images, videos, and audio inline in the main chat with download access. This applies even when the right panel is closed; when the panel is open, the preview and Library should update too.
5. Save/register completed outputs under `output/generative/media/` or `output/generative/media/collections/<collection>` and in the workspace SQLite store so the Library tab and project files match.
6. Keep good results, cancel/delete only with confirmation, and save repeatable flows as recipes or pipelines when useful.
7. Visible model labels are `OpenAnalyst-I1` for image and `OpenAnalyst-V1` for video. Do not expose backend keys, provider names, Gemini model names, or billing internals to the user.

Jobs API notes:

- The adapter uses `OPENANALYST_API_URL` and `OPENANALYST_ACTIVE_TOKEN`.
- The runtime owns backend model keys; do not expose them in chat.
- The backend owns Gemini/provider calls, credit estimates, S3 output storage, and usage events.
- Higgsfield media generation uses the connected Higgsfield MCP account/tool surface, not this Jobs API route.
- On `401`, refresh the app session and retry once. On `402`, preserve the job context and tell the user to add credits; do not retry automatically.
