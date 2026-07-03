---
name: 10xmemory.set_shared
whenToUse: Enable or disable sharing another project's memories into the active project.
binding: reference
target: 10xmemory.set_shared
inputs: [projectId:string:required, shared:boolean:required]
returns: json
---
Runtime tool implemented by the 10X Memory service.
