---
name: marketing.list_media
whenToUse: When you need the calendar's media library — the images/videos available to attach to a post. The composer's media picker uses this, and the chat can list what assets are on hand before drafting.
binding: script
target: list-media.ts
returns: json
---
List the files in the marketing calendar's media library.

1. Runs `Scripts/list-media.ts`, reading `{project}/output/marketing-calendar/media/` (created on first use).
2. Returns `{ ok, dir, media:[{ name, path:"media/<name>", kind:"image"|"video"|"file", size, modified }] }`, newest first.
3. `path` is the canonical relative reference a post stores in its `media` array, and what `assetUrl(path)` resolves to a thumbnail URL.
4. Read-only, no inputs — safe to call freely / on a schedule.
