---
name: email.data_version
whenToUse: Internal — a cheap change token (the local output/email/state/ui.json mtime). The plugin-app host polls it to push live "data-changed" refreshes to the UI when the plugin's local state changes. Live 10x campaign/domain reads have their own Refresh.
binding: script
target: app#dataVersion
inputs: []
returns: json
---
Return { version } = output/email/state/ui.json's last-modified time in milliseconds (0 if absent). Changes when the local UI state (e.g. the selected campaign id) is written.
