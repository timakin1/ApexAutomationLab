---
name: whatsapp.get_qr
whenToUse: Fetch the QR code for a WhatsApp session that is waiting for phone authentication.
binding: reference
target: whatsapp.get_qr
inputs: [sessionId:string!]
returns: json
---

Returns the QR code as a data URL.
