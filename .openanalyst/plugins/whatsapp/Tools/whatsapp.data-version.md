---
name: whatsapp.data_version
whenToUse: Internal change token from the project-local WhatsApp SQLite cache. The plugin-app host polls it to push live data-changed refreshes when sessions or messages are cached.
binding: reference
target: whatsapp.data_version
inputs: []
returns: json
---

Return `{ version }` from `.openanalyst/plugins/whatsapp/db/whatsapp.sqlite`
(0 if absent). Changes whenever session status or recent messages are written
to the project-local WhatsApp cache.
