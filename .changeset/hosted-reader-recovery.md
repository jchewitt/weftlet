---
"@weftlet/toolkit": patch
---

Recover an expired hosted reader lease once per read by reopening the identical verified generation. Monitor the startup reader through authenticated `GET /readyz` and compare independent saved assertions with `weftlet hosted check`. Reports distinguish lease, transport and evidence mismatches.
