---
name: generative.upload
whenToUse: Import an uploaded Generative Studio file into output/generative workspace storage and the workspace SQLite library.
binding: reference
target: generative.upload
inputs: [command:string:required, filename:string:required, mime:string, byteSize:number, filePath:string:required, studio:string, kind:string]
returns: json
---
The runtime receives upload files through the host upload bridge.
