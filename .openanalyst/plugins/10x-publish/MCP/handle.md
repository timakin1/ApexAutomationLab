---
id: handle-mcp
name: 10X Handle MCP
url: https://{handle}.mcp.10x.in/mcp
transport: remote
auth: jwt
---
The per-handle hosted MCP connector for the Product Suite handle bound to the active project.

- `{handle}` is filled from the Product Suite handle bound to the active project.
- The Product Suite auth context discovers the account and handles; the handle MCP itself uses the saved handle PAT when live publishing requires it.
- The authoritative runtime URL is `https://{handle}.mcp.10x.in/mcp`; do not replace it with project MCP JSON or stale plugin-local handle state.
- Exposes the live handle MCP capability list, including page/site/file/publish families. Discover the real tool names first, then call only names returned by the live MCP response.
- Surfaced to both the plugin app context and the main chat as file-driven context; the model must use core tools, scripts, or real MCP routes, not invented plugin tool calls.
