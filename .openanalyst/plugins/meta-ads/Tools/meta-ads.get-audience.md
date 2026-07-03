---
name: meta_ads.get_audience
whenToUse: Track one audience — full detail (size range, retention, delivery + operation status, source, timestamps). Used by the audience detail/track view.
binding: script
target: app#getAudience
inputs: [id:string:required]
returns: json
---
Return `{ ok, audience:{ id, name, subtype, description, sizeLower, sizeUpper, size, retentionDays, deliveryStatus, operationStatus, country, ratio, createdAt, updatedAt } }`.
