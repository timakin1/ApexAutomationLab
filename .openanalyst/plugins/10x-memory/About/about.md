# 10X Memory

10X Memory is the OA-02 system platform plugin. It provides the shared memory provider used by the main composer and by installed plugin apps.

It keeps memories scoped by workspace, project, user, canvas/output, and plugin attribution. The active project can inherit memories from selected projects, so the AI can use context from connected work without mixing every project by default.

This folder is the system UI and contract the catalog, plugin template, and AI instructions read first. The TypeScript package remains the backing runtime service for memory provider hooks, prompt injection, SQLite migrations, executable memory tools, and the indexed `Memory.md` file list.

The Memory Files surface shows both saved DB memory records and literal `Memory.md` files from the active project root, `.openanalyst/Memory.md`, and installed plugin app folders under `.openanalyst/plugins/**`. Legacy lowercase `memory.md` files remain readable as fallback.

10X cloud knowledge uses only the Product Suite handle bound to the active project. Memory does not choose a separate handle and does not fall back to an account roster. Fetched knowledge results become workspace SQLite memory, active-project `Memory.md`/`Learnings.md` context, or `output/10x-memory` cache/export files when they are durable.
