---
id: tenx-login
name: 10X Account
provider: Product Suite
auth: jwt
---
10x Email runs on the Product Suite handle bound to the active project (connection = "10x").

- The control-plane JWT comes from Product Suite Settings for the active project - NEVER from environment variables or a token in a script.
- It is held in the central shared control-plane store with refresh; the plugin reads it via the project-bound Product Suite context. Every `email.*` http tool is auto-authed by `executeHttpTool` (Authorization: Bearer <token>), and `:handle` resolves from the active project's Product Suite handle.
- When the project is bound, the account view loads live campaigns / domains / senders / templates and normalizes responses into output/email state, SQLite, and dashboard artifacts. When no project handle is bound, the view shows a project Product Suite binding notice.
- The local `app#` script handlers (state + compose + validators) run with NO token — they only transform fetched JSON or local UI state.
