---
name: meta_ads.list_accounts
whenToUse: When the user wants to see or switch the Meta ad accounts their token can manage.
binding: script
target: app#listAdAccounts
inputs: []
returns: json
---
List the ad accounts the connected token can manage → `{ accounts: [{ id, accountId, name, status, currency, amountSpent, balance }] }`.
