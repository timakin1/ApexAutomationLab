# OA-06 WhatsApp

System plugin id: OA-06
Plugin id: whatsapp
Plugin app: WhatsApp

OA-06 WhatsApp is the active project's provider-session messaging workspace. It
connects a WhatsApp phone through QR/API login, keeps the approved phone session
available, caches session and message state, and enables message workflows from
the OpenAnalyst UI and AI.

## Engine Priority

- Read this `Index.md` first when the WhatsApp plugin app is opened or when the
  user asks for WhatsApp work.
- Treat capital-start Markdown files such as `Index.md`, `README.md`,
  `Bots/*.md`, `Skills/*.md`, `Tools/*.md`, and `Agents/*.md` as priority
  instructions.
  `.md`, `.Md`, and `.MD` are equivalent.
- Skills are reusable workflows. Tools files are tool metadata and routing
  declarations. Do not invent tool names from prose.
- Only call real tools that are visible in the active runtime schema/session.
  If a tool is not visible, report that it is unavailable and use file context
  or safe planning instead.

## Session And Project Scope

- A chat session can open WhatsApp alone or alongside other right-panel plugin
  apps. That opened app set is session-scoped priority context.
- Switching chat sessions can switch the active plugin-app container. Do not use
  stale right-panel apps from another session.
- WhatsApp definitions, bots, skills, agents, tools metadata, and reusable scripts
  stay under `.openanalyst/plugins/whatsapp`. Provider-session cache files,
  generated reports, media, exports, and other runtime output stay under
  `output/whatsapp` or declared project-scoped runtime stores.
- The active project owns one Product Suite handle. WhatsApp inherits that
  project-bound handle only for project context and cross-plugin workflows. The
  Product Suite handle is not a WhatsApp phone login and cannot replace the
  provider QR/API session.

## Data Planes

- Provider runtime/API: the approved WhatsApp phone session, QR login, and real
  WhatsApp actions, including `whatsapp.connect_session`,
  `whatsapp.disconnect_session`, `whatsapp.send_text`,
  `whatsapp.send_media`, `whatsapp.list_messages`, and
  `whatsapp.connection_status`.
- Plugin cache: `.openanalyst/plugins/whatsapp/db/whatsapp.sqlite`, created on
  demand by `Scripts/app.ts`. It contains the raw cache and derived bot-facing
  tables for sessions, chats, contacts, messages, aliases, automation settings,
  and automation run history. Read `DB/schema.md` before querying it.
- File-driven context: `README.md`, `Skills/connect-whatsapp.md`,
  `Skills/send-whatsapp.md`, `Bots/`, `Agents/`, `Tools/`, `Scripts/app.ts`,
  `Scripts/templates/`, `DB/schema.md`, and the app views.
- UI surfaces: Account/session setup, session status, recent messages, and send
  readiness.

## Provider Action Rules

- Before sending, call `whatsapp.connection_status` unless it was checked
  moments ago in the same turn.
- A saved phone number is not enough for sending. Only `canSendMessages:true` or
  a Ready session means messages can be sent.
- Message sends are external writes. Ask for missing destination and message
  body, show bulk/outreach payloads before sending, and never claim a message was
  sent unless the actual provider/runtime tool returned success.
- Do not stop, delete, or log out sessions during normal refreshes. Keep the
  approved phone login available across app refreshes and tab switches.

## Reusable Workflows

- Use `Skills/connect-whatsapp.md` for QR login and readiness checks.
- Use `Skills/send-whatsapp.md` for single or campaign message sends.
- Use `Bots/whatsapp-oa-agent.md` and `Agents/whatsapp-oa-agent.md` when the
  main chat delegates WhatsApp work to the bundled WhatsApp OA Agent.
- Use `Skills/whatsapp-script-authoring.md`, `Skills/whatsapp-db-context.md`,
  and `Skills/whatsapp-live-cdp.md` before creating reusable DB or live-panel
  automation scripts.
- CRM filtered contacts, Generative Studio media, and Email workflows may feed
  WhatsApp inputs, but WhatsApp sends only through its own visible provider
  tools and only when Ready.
- For repeated multi-step WhatsApp work, prefer a reusable script or skill update
  inside `.openanalyst/plugins/whatsapp`, keep produced files in `output/whatsapp`,
  then record the path in project memory/learnings.
