---
id: openanalyst-session
name: OpenAnalyst Session
provider: OpenAnalyst
auth: jwt
---
Generative Studio uses the user's OpenAnalyst app session and workspace storage. It does not use a local token credential vault.

All visible model identifiers should be shown as `OpenAnalyst-I1` (image) / `OpenAnalyst-V1` (video). Do not expose backend model keys, provider-specific names, or raw job-provider identifiers in UI text or AI responses.
