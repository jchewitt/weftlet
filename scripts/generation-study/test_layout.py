import unittest
from copy import deepcopy
from layout import pack, unpack, rows


class ProjectionTests(unittest.TestCase):
    manifest = dict(
        snapshotId="generation-1", commitSha="commit-1", repositoryId="example"
    )
    fact = dict(
        id="fact-1",
        snapshotId="generation-1",
        predicate="references",
        subject={"id": "a"},
        object={"id": "b"},
        authority="inferred",
        provenance=dict(commitSha="commit-1", sourcePath="src/a.ts", startLine=17),
        nestedEvidence={"commitSha": "cited-original", "id": "nested-id"},
    )

    def test_reuse_keeps_generation_and_fact_identity(self):
        second = dict(self.manifest, snapshotId="generation-2", commitSha="commit-2")
        revised = dict(
            self.fact,
            id="fact-2",
            snapshotId="generation-2",
            provenance=dict(self.fact["provenance"], commitSha="commit-2"),
        )
        first_key, _, _ = pack(self.fact, self.manifest, True)
        key, record, overrides = pack(revised, second, True)
        self.assertEqual(first_key, key)
        self.assertEqual(
            unpack(key, record, revised["id"], overrides, second, True), revised
        )
        known = set()
        list(rows(dict(manifest=self.manifest, facts=[self.fact]), True, known))
        new = list(rows(dict(manifest=second, facts=[revised]), True, known))
        self.assertIn("fact:fact-2", new[1])
        self.assertNotIn("fact:fact-1", new[1])
        self.assertEqual(len(known), 1)

    def test_override_and_nested_citations(self):
        original = deepcopy(self.fact)
        manifest = dict(self.manifest, snapshotId="new", commitSha="new")
        key, record, overrides = pack(original, manifest, True)
        self.assertEqual(overrides, {"snapshot": "generation-1", "commit": "commit-1"})
        self.assertEqual(
            unpack(key, record, original["id"], overrides, manifest, True), self.fact
        )
        for change in [
            dict(authority="declared"),
            dict(provenance=dict(original["provenance"], startLine=18)),
            dict(nestedEvidence={"commitSha": "different", "id": "nested-id"}),
        ]:
            changed = dict(original, **change)
            self.assertNotEqual(key, pack(changed, manifest, True)[0])

    def test_corrupt_records(self):
        for shared in (True, False):
            key, record, overrides = pack(self.fact, self.manifest, shared)
            with self.assertRaisesRegex(ValueError, "checksum"):
                unpack(
                    key, record + " ", self.fact["id"], overrides, self.manifest, shared
                )
        with self.assertRaisesRegex(ValueError, "Fact ID"):
            unpack(key, record, "another-id", overrides, self.manifest, False)
