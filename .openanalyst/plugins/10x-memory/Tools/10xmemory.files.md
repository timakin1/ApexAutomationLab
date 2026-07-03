---
name: 10xmemory.files
whenToUse: List saved memory records plus literal Memory.md files visible in the active project and installed plugin apps.
binding: reference
target: 10xmemory.files
inputs: [limit:number]
returns: json
---
Runtime tool implemented by the 10X Memory service.

Returns:

- `files`: DB-backed OpenAnalyst memory records after project federation.
- `memoryFiles`: literal markdown files named `Memory.md` from `Memory.md`, `.openanalyst/Memory.md`, and `.openanalyst/plugins/**/Memory.md`. Legacy lowercase `memory.md` is readable as a fallback.

Use `memoryFiles[].path` with core read/search/edit tools for full file content. Do not invent memory file locations.
