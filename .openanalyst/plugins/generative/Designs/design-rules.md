---
id: generative.design.rules
title: Generative Studio Design Rules
enabled: true
---

Use the OpenAnalyst model identity (`OpenAnalyst-I1` for image, `OpenAnalyst-V1` for video) everywhere the user sees model text. Backend provider model ids must stay hidden.

UI expectations:
- Generate page: prompt input, mode controls, recipe/brand controls, run status, and live output preview.
- Library page: folders, collections, thumbnails, filter/search, image/video preview, reference reuse, animate, and delete/move actions when available.
- Workflows page: pipeline list, visual workflow preview, run history, and status polling.
- Account page: connected OpenAnalyst account state only; generation rides the app session.

