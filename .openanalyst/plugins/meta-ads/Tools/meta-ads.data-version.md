---
name: meta_ads.data_version
whenToUse: Internal — cheap change token (output/meta-ads/state/meta.json mtime). The plugin-app host polls it to push live "data-changed" refreshes when tokens/accounts change.
binding: script
target: app#dataVersion
inputs: []
returns: json
---
Return { version } = output/meta-ads/state/meta.json's mtime in ms (0 if absent).
