---
name: marketing.import_media
whenToUse: When the user (or another app — Generative Studio, a folder picker, the chat) wants to ADD a file to the calendar's media library so it can be attached to a post. Hand it a local absolute path or an https URL.
binding: script
target: import-media.ts
inputs: [source:string:required, filename:string]
returns: json
---
Copy a file INTO the marketing calendar's media library so the calendar owns it.

1. Runs `Scripts/import-media.ts` with `{ source, filename? }`. `source` is an absolute local file path OR an `https://` URL (the file is downloaded). `filename` optionally overrides the stored name.
2. Copies into `{project}/output/marketing-calendar/media/`, de-duplicating the name (`foo.png` → `foo-1.png` if taken).
3. Returns `{ ok, name, path:"media/<name>" }`. Attach `path` to a post via `marketing.add_entry`'s `media` array.
4. This is the deposit path for the cross-app workflow: any app drops files here, then they map onto the calendar (show / draft / drag-drop) like first-class assets.
