---
name: whatsapp.list_messages
whenToUse: Read recent WhatsApp messages for a session.
binding: reference
target: whatsapp.list_messages
inputs: [sessionId:string, chatId:string, limit:number, offset:number]
returns: json
---

If `sessionId` is omitted, the first connectable session is used. The local
runtime fills transport values.
