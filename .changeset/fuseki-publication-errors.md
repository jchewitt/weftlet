---
"@weftlet/toolkit": patch
---

Report the first failed Fuseki staging phase and its checkpoint counts. If releasing the writer lease also fails, preserve both errors in order so operators can identify the original failure.
