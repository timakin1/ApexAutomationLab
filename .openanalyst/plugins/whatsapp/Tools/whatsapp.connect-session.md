---
name: whatsapp.connect_session
whenToUse: Create or reuse a WhatsApp session, start it, and return a QR code if the phone needs to scan.
binding: reference
target: whatsapp.connect_session
inputs: [name:string, resetExisting:boolean]
returns: json
---

Use this for the normal connect flow. The local runtime starts itself and fills
transport values. Set `resetExisting` only when the user explicitly wants a fresh
QR or a stale not-ready login must be cleared first. Ready sessions are reused.
