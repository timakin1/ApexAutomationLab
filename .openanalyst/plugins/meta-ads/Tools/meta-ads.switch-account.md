---
name: meta_ads.switch_account
whenToUse: Switch the active Meta ad account to another configured Meta ad account (one already added via a provider token). All read tools (summary, campaigns, insights) then use that provider token + ad account id.
binding: script
target: app#switchAccount
inputs: [accountID:string:required]
returns: json
---
Set the active account to accountID (act_…). Errors if that account isn't part of any stored token — add its token via meta_ads.connection first.
