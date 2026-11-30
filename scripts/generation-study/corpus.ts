// Public two-commit study input. Uses real SCIP and a deterministic local prose extractor.
import assert from 'node:assert/strict';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { persistedJsonDigest } from '@weftlet/core';
import { largeTypeScriptProject } from '../../tests/fixtures/large-typescript-project.js';

const [directory, modules = '8', functions = '14'] = process.argv.slice(2);
const validSize = (value: string) => /^\d+$/.test(value) && Number(value) >= 2 && Number(value) <= 200;
if (!directory || ![modules, functions].every(validSize)) {
  throw Error('Usage: corpus.ts <new-directory> [modules 2..200] [functions 2..200]');
}
await mkdir(directory);
const fixture = await largeTypeScriptProject(Number(modules), Number(functions));
try {
  for (const generation of ['a', 'b']) {
    if (generation === 'b') {
      const path = 'src/module-0.ts';
      const source = fixture.files[path]!.replace(/^export function stage1\(.*$/m,
        'export function nextStage(value: number) { return normalize(value); }');
      assert.notEqual(source, fixture.files[path]);
      await writeFile(join(fixture.root, path), source);
      const doc = 'docs/rule-0.md';
      await writeFile(join(fixture.root, doc), fixture.files[doc]!.replaceAll('src/module-0.ts', 'src/module-1.ts'));
      await fixture.git('add', doc, path);
      await fixture.git('-c', 'user.name=Public corpus', '-c', 'user.email=fixture@example.invalid',
        '-c', 'commit.gpgsign=false', 'commit', '-qm', 'Change one owner reference and one implementation');
    }
    const built = await fixture.app.hydrator.hydrate({ ref: 'HEAD', headName: 'default' });
    assert.equal(built.semanticExtracted, generation === 'a' ? 18 : 1);
    assert.equal(built.semanticReused, generation === 'a' ? 0 : 17);
    await writeFile(join(directory, generation + '.json'), JSON.stringify(built.snapshot));
    console.log(JSON.stringify({
      generation, facts: built.snapshot.facts.length, digest: persistedJsonDigest(built.snapshot),
      extracted: built.semanticExtracted, reused: built.semanticReused, commit: built.snapshot.manifest.commitSha,
    }));
  }
} finally {
  await rm(fixture.root, { recursive: true, force: true });
}
