---
"@weftlet/toolkit": patch
---

Fix CLI and MCP startup on fresh npm installs by updating the Comunica SPARQL engine to match its query actors. Weftlet now loads that engine only for local SELECT queries. Existing snapshots and configuration remain compatible.
