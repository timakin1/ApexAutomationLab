---
name: dashboard.read_artifact
whenToUse: When opening a specific artifact returned by dashboard.list_artifacts so Dashboard can render it.
binding: script
target: app#readArtifact
inputs: [path:string:required]
returns: json
---
Read one artifact under `output/` so it can be opened and rendered.

1. `path` must be a file under `output/` with no traversal.
2. Text artifacts return `{ ok, path, type, content }`.
3. Binary artifacts return `{ ok, path, type, src }`, where `src` is loaded through the host file bridge.
