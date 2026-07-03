---
name: meta_ads.connect
whenToUse: Internal compat — called by the Account view after connection() to confirm the credential sync. The plugin already stores the token, so this is a success no-op.
binding: script
target: app#connect
inputs: [accessToken:string, credentialLabel:string]
returns: json
---
No-op success { ok:true } — the token is stored by meta_ads.connection.
