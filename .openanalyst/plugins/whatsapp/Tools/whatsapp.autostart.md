---
name: whatsapp.autostart
whenToUse: Read or set whether OA-WhatsApp starts automatically when OpenAnalyst launches. Pass enabled to change it (enabling also starts the service right away); omit enabled to read the current value.
binding: reference
target: whatsapp.autostart
inputs: [enabled:boolean]
returns: json
---

Return `{ ok, data: { enabled } }`. Controls the desktop start-at-launch
behavior of the local OA-WhatsApp service. The value is stored in the shared
connector data dir, so one setting covers every project. Enabling it also
boots the service immediately, so the Accounts toggle doubles as a manual
start button.
