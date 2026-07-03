---
name: marketing.legends
whenToUse: List, add, or remove the marketing calendar's LEGENDS — the categories events are color-coded by (e.g. Email, Social, Launch). op:"list" returns all; op:"add" with name + color creates one; op:"remove" with name deletes one. Use this to manage calendar categories on the user's behalf when they ask to add/rename/sort/remove a legend.
binding: script
target: legends.ts
inputs: [op:string, name:string, color:string]
returns: json
---
Manage the marketing calendar legends (categories) in the plugin's state/legends.json.

- op "list" → `{ ok, legends: [{ name, color }] }`
- op "add" `{ name, color }` → adds a legend (idempotent on name); color is a hex like `#4f86f0`.
- op "remove" `{ name }` → removes the legend with that name.

A calendar event's `channel` is its legend name; the event takes that legend's color.
