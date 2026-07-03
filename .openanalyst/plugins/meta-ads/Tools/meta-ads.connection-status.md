---
name: meta_ads.connection_status
whenToUse: Read the current Meta Ads connection — the active account plus the FULL list of connected tokens and their ad accounts (tokens masked to last-4) for the account switcher.
binding: script
target: app#connectionStatus
inputs: []
returns: json
---
Return { connected, account, adAccountId, activeAccountId, connections[] } where connections[] is every stored token owner (label/ownerName + tokenLast4) with its accounts (id/name/currency/active). tokens are never returned.
