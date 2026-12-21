---
"@weftlet/toolkit": minor
---

Serve multiple retained Fuseki snapshots from one Weftlet API. Enable `hosted serve --history-readers <1..8>` only for clients authorized to read all retained publications in the configured repository and scope. MCP and JavaScript clients keep their existing snapshot pins. Open a selected graph with the viewer’s `#snapshot=<encoded-id>` link. The default remains a single snapshot. Existing published graphs require no migration.
