---
"@weftlet/toolkit": patch
---

Report the first semantic output rejection with a safe subtype, validation stage and relevant indexes, field or size limits in `hydrate --json --quiet` and human diagnostics. Invalid citations now consistently report an extraction gap. Valid artifacts remain reusable, and rejected output never triggers an automatic retry.
