---
name: generative.open_collection
whenToUse: Set the active Library folder (collection) — generations and the gallery scope to it. The AI selects a folder as the output destination; the user can switch folders manually.
binding: reference
target: generative.open_collection
inputs: [collectionId:string]
returns: json
---
Pass an empty collectionId to show the whole Library.
