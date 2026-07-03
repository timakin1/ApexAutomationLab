---
name: 10xmemory.knowledge
whenToUse: Read 10X knowledge entries for the Product Suite handle bound to the active project when Memory is connected.
binding: reference
target: 10xmemory.knowledge
inputs: [query:string, limit:number]
returns: json
---
Runtime tool implemented by the 10X Memory service. Fetched knowledge must be treated as materialized project state: cache or export normalized results into the workspace SQLite memory store, active-project `Memory.md`/`Learnings.md` files, or `output/10x-memory` before using them as durable context.
