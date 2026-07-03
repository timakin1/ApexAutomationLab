---
name: whatsapp.send_text
whenToUse: Send a WhatsApp text message after the user clearly asks to send one.
binding: reference
target: whatsapp.send_text
inputs: [sessionId:string, phoneOrChatId:string!, text:string!]
returns: json
---

If `sessionId` is omitted, the first ready session is used. The local runtime
fills transport values.
