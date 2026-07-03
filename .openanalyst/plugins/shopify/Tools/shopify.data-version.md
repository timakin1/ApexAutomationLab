---
name: shopify.data_version
whenToUse: Internal — a cheap change token (the local output/shopify/state/shopify.json mtime). The plugin-app host polls it to push live "data-changed" refreshes to the UI when the plugin's local store changes (e.g. an ingested snapshot or a focus change).
binding: script
target: app#dataVersion
inputs: []
returns: json
---
Return { version } = output/shopify/state/shopify.json's last-modified time in milliseconds (0 if absent). Changes whenever the local Shopify store state is written.
