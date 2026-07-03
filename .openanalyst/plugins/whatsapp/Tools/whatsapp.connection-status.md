---
name: whatsapp.connection_status
whenToUse: Check whether WhatsApp is Ready for messages, restoring login, or waiting for QR.
binding: reference
target: whatsapp.connection_status
inputs: []
returns: json
---

Returns safe connection metadata only. The local runtime fills transport values.
Use `canSendMessages` or a Ready session as the send gate.
