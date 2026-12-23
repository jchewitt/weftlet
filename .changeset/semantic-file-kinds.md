---
"@weftlet/toolkit": patch
---

Let built-in semantic providers delegate physical file classification to Weftlet. Explicit mismatches still fail and report the expected and received kinds without revealing paths. The new Codex, Claude Code and OpenCode generation contracts require a one-time refresh of selected semantic documents. Review `hydrate --plan --json` before approving model use. Existing snapshots remain readable.
