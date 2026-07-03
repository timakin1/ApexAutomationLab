---
id: google-calendar
name: Google Calendar Integration
transport: runtime
auth: user-provider-connection
---

DOCUMENTATION ONLY - external Google Calendar actions must come from tools that
are visible in the active runtime schema/session.

Marketing Calendar stores local entries through `marketing.*` tools. When the
runtime exposes Google Calendar provider tools, discover their schema first and
call only visible tools with schema-valid params. If no provider tools are
visible, keep the work local and tell the user Google Calendar is unavailable in
this session.
