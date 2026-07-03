---
name: meta_ads.connection
whenToUse: Validate a Meta Marketing API access token and connect it. Fetches the token's ad accounts, stores the token (multi-account), and sets the active account. The Account view's "Connect account" calls this; the user adds more tokens the same way.
binding: script
target: app#connection
inputs: [accessToken:string:required, label:string]
returns: json
---
Validate the access token via GET /me/adaccounts, store it as a connection (token + its ad accounts) in output/meta-ads/state/meta.json, and set the active account if none is set. Returns { ok, connected, account, adAccountId, accountsFound } on success or { ok:false, error } when the token is invalid/expired or has no ad accounts.
