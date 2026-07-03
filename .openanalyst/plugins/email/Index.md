# OA-11 10x Email

System plugin id: OA-11
Plugin id: email
Plugin app: 10x Email

OA-11 10x Email is the active project's campaign email control workspace. It
works through the Product Suite handle bound to the active project for
campaigns, domain identity, sender profiles, templates, campaign rules, delivery
timeline, and dashboard context.

## Engine Priority

- Read this `Index.md` first when 10x Email is opened or when the user asks for
  campaign email operations.
- There is deliberately no send tool. Do not invent email sending actions.
- Use visible `email.*` tools only. Tools files are metadata/routing
  declarations, not tool calls to invent from prose.

## Session And Project Scope

- Opened plugin apps are session-scoped priority context.
- Email definitions, skills, agents, tools metadata, and reusable scripts stay
  under `.openanalyst/plugins/email`. Selected campaign state, normalized rows,
  dashboard artifacts, exports, cache files, and other runtime output stay under
  `output/email` or declared project-scoped runtime stores.
- Use only the Product Suite handle bound to the active project. Do not use a
  different handle or create a plugin-local 10X auth path.

## Action Rules

- Reads may run when the project-bound account/handle context is connected.
- Campaign, rule, sender, template, status, and domain writes are
  confirmation-gated through declared `email.gate_*` tools and validation.
- Never report a campaign/rule/template/sender/domain change as complete unless
  the real runtime tool returned success.
- CRM can feed audiences into email planning, but email write-back stays gated in
  this plugin.
