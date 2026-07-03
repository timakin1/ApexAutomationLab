---
name: generative.delete_collection
whenToUse: Delete a Library folder (collection). Assets in it are kept (moved out of the folder), only the folder is removed.
binding: reference
target: generative.delete_collection
inputs: [collectionId:string:required]
returns: json
---
Use to remove an empty or unwanted Library folder.
