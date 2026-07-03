# OA-09 Generative Studio

System plugin id: OA-09
Plugin id: generative
Plugin app: Generative Studio

Generative Studio creates images and videos for the active project.

## Engine Rule

For an image request, call `generate_image`.

For a video request, call `generate_video`.

Do not search for extra generation commands, helper tools, metadata files, or provider-specific tool names. The core tool owns the Generative Studio runtime call.

If the needed core tool is not visible in the current tool schema, say generation is not connected in this session. Do not invent another tool name.

## Image

Call:

```text
generate_image(prompt: "<user image request>")
```

Only add optional parameters when the user asks for them or the active Generative Studio UI already provides them:

- `collection`
- `count`
- `aspectRatio`
- `size`
- `negativePrompt`
- `assetIDs`
- `referenceImageUrls`

The result should appear inline in chat as an image.

## Video

Call:

```text
generate_video(prompt: "<user video request>")
```

Only add optional parameters when the user asks for them or the active Generative Studio UI already provides them:

- `provider`
- `collection`
- `count`
- `aspectRatio`
- `duration`
- `resolution`
- `negativePrompt`
- `assetIDs`
- `referenceUrls`
- `firstFrameUrl`
- `lastFrameUrl`
- `cameraStyle`
- `motionStrength`

The result should appear inline in chat as a playable video.

## Output

The core generation tools save completed assets into the active project under `output/generative` and register them in the Generative Studio Library.

If the Generative Studio right panel is open, the same generated asset should also update the preview and Library there.

The `.openanalyst/plugins/generative` folder is for plugin instructions, skills, metadata, and reusable scripts. Generated media does not belong there.
