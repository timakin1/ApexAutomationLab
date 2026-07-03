---
name: whatsapp.send_media
whenToUse: Send an image, video, audio, PDF, archive, Office file, or other WhatsApp-supported document after the user clearly asks to send an attachment.
binding: reference
target: whatsapp.send_media
inputs: [sessionId:string, phoneOrChatId:string!, base64:string!, mimetype:string!, filename:string, caption:string]
returns: json
---

Use a Ready WhatsApp session. Ask for the destination and attachment if either
is missing. Route images, video, and audio as media; route every other file as a
WhatsApp document. The local runtime fills transport values.
