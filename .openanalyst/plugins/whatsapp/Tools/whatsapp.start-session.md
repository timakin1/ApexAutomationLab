---
name: whatsapp.start_session
whenToUse: Start an existing WhatsApp session engine when the user asks to connect or resume a session.
binding: reference
target: whatsapp.start_session
inputs: [sessionId:string!]
returns: json
---

Starts the WhatsApp session. Existing phone-login data is reused. The local
runtime fills transport values.
