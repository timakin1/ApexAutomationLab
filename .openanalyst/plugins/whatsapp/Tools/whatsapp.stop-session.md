---
name: whatsapp.stop_session
whenToUse: Stop a running WhatsApp session engine without logging the phone out.
binding: reference
target: whatsapp.stop_session
inputs: [sessionId:string!]
returns: json
---

Stopping disconnects the running engine but preserves phone-login session data.
The local runtime fills transport values.
