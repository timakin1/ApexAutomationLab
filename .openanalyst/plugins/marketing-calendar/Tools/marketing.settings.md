---
name: marketing.settings
whenToUse: Read or update the user's Marketing Calendar PREFERENCES — which channels they plan across (activeChannels), the channel new campaigns default to (defaultChannel), whether the chat may auto-draft and fill the calendar (autoPlan), and whether they want pre-publish reminders (reminders). op:"get" returns the current settings; op:"set" updates the provided fields. Read these (op:"get") before planning so you respect the user's active channels and auto-plan choice.
binding: script
target: settings.ts
inputs: [op:string, activeChannels:string, autoPlan:boolean, reminders:boolean, defaultChannel:string]
returns: json
---
Read / write the Marketing Calendar preferences in the plugin's own `state/settings.json`.

- op `"get"` → `{ ok, settings: { activeChannels, autoPlan, reminders, defaultChannel } }`
- op `"set"` with any of `{ activeChannels, autoPlan, reminders, defaultChannel }` → persists those fields and returns the merged settings.

`activeChannels` is a list of channel names (e.g. `email`, `instagram`, `x`, `linkedin`). The UI and the chat share this one source — respect `activeChannels` and `autoPlan` when planning.
