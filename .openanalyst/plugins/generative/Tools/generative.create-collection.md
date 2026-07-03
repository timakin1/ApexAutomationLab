---
name: generative.create_collection
whenToUse: Create a new Library folder (collection) under output/generative/media/collections to organize generated and uploaded assets. The user can create folders manually; the AI can create one to use as the output destination.
binding: reference
target: generative.create_collection
inputs: [name:string:required]
returns: json
---
Use to add a Library folder; new generations can then be saved into it.
