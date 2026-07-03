---
id: tenx-product-suite
name: 10X Product Suite
provider: Product Suite
auth: product-suite-context
---
10X Publish uses the central Product Suite account and project-bound handle
supplied by OpenAnalyst.

- Do not prompt for, store, or rotate plugin-local tokens in this plugin.
- The engine exposes only the project-scoped runtime context to this plugin.
- The Account view is connection status only; Product Suite owns sign-in,
  project handle selection, refresh, and credential rotation.
- Tools and MCP calls use the Product Suite handle bound to the active project.
