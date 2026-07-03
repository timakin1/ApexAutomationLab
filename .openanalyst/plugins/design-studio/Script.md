# Script

This file is the reusable-script path index for this plugin app.

`Script.md` stores script references and reuse notes. Do not put long script bodies here. Put executable scripts in `Scripts/` or another explicit project/plugin script folder, then record the path here.

A reusable script can be Python, TypeScript, JavaScript, or any runtime that fits the task and the active project. Use small parameterized scripts with placeholders for user, project, handle, credential, IDs, filters, dates, file paths, collection IDs, campaign IDs, and other runtime values.

Record each durable script with:

- Path: the exact project/plugin-relative script path.
- Runtime: Python, TypeScript, JavaScript, or another supported runtime.
- Purpose: the repeatable action it performs.
- Inputs/placeholders: values the engine should fill at run time.
- Outputs/state: files, DB rows, assets, memory, or external systems it updates.
- Real calls: exact visible runtime tools, MCP catalog tool names, APIs, or files it relies on.
- Reuse rule: when future chats should run it as-is, modify it, or do a one-off action instead.

When a script becomes useful beyond the current pass, also write the script path into Memory.md or Learnings.md so future sessions can find and reuse or update it quickly.