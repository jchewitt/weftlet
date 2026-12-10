import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { persistedJsonDigest, sha256 } from '@weftlet/core';
import { explorerFixture } from '../../examples/explorer/fixture.js';

export async function volumeBundle(work: string, repository: string, id: string, unresolved: string[] = []) {
  const raw = explorerFixture(600);
  const facts = raw.facts.map(f => ({ ...f, snapshotId: id }));
  const snapshot = { ...raw, facts, unresolved, manifest: { ...raw.manifest, repositoryId: repository, snapshotId: id,
    extractorVersions: { assembly: 'standalone-graph-v12' }, configurationDigest: sha256('fixture'),
    contentDigest: persistedJsonDigest(facts) } };
  const directory = join(work, id);
  await mkdir(directory);
  const data = JSON.stringify(snapshot), bytes = Buffer.byteLength(data);
  const manifest = JSON.stringify({ format: 'weftlet-snapshot-bundle', version: 1, snapshot: snapshot.manifest,
    exportingToolkitVersion: 'public-fixture', persistedGraphDigest: persistedJsonDigest(snapshot), payloadBytes: bytes,
    files: [{ name: 'snapshot.json', bytes, sha256: sha256(data) }] });
  await writeFile(join(directory, 'snapshot.json'), data);
  await writeFile(join(directory, 'manifest.json'), manifest);
  return { directory, hash: sha256(manifest), proof: facts[0]! };
}
