---
"@weftlet/toolkit": patch
---

Reduce TDB2 allocation during hosted publication by committing bounded groups of existing assertion checkpoints together. Interrupted imports can reuse checkpoints written by earlier toolkit versions.

Large generation metadata strings now use shorter SPARQL tokens in the same guarded transaction. Publication keeps the original stored RDF literals, digests and request timeout.
