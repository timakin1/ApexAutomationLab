---
name: meta_ads.remove_connection
whenToUse: Remove a stored Meta access token (and its ad accounts) from the connection list. Use connectionId from meta_ads.connection_status.
binding: script
target: app#removeConnection
inputs: [connectionId:string:required]
returns: json
---
Delete the connection. If it owned the active account, the active account moves to the first remaining connection (or none).
