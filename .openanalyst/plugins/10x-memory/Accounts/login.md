---
id: tenx-memory-account
name: 10X Memory Account
provider: OpenAnalyst / 10X
auth: jwt
---
10X Memory uses the Product Suite handle bound to the active project when 10X knowledge sync is available. It does not use a local token credential vault or a separate Memory handle picker.

Workspace, project, and user memory rows are stored in the workspace SQLite memory database. Plugin-written memories are attributed by plugin id and remain visible through the shared memory provider.
