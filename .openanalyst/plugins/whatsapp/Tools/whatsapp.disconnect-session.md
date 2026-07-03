---
name: whatsapp.disconnect_session
whenToUse: Disconnect and remove the current WhatsApp phone login so the user can scan a fresh QR.
binding: reference
target: whatsapp.disconnect_session
inputs: [sessionId:string!]
returns: json
---

Use only when the user asks to disconnect, remove, reset, or relink the current
WhatsApp phone session. The local runtime fills transport values.
