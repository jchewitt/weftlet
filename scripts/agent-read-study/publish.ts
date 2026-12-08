// Private, colocated source-checkout publisher. Explicit expected head makes retries safe.
import { readFile } from 'node:fs/promises';
import { stageFusekiBundle } from '../../src/application/delivery/fuseki.js';
import { FusekiPublications } from '../../src/storage/fuseki/publication.js';
import { fusekiVolumeGuard } from '../../src/storage/fuseki/volume.js';
import { Dataset } from './reader.js';

const [settings, bundle, digest, previous, ...extra] = process.argv.slice(2);
const hex = /^[0-9a-f]{64}$/;
if (!settings || !bundle || !digest || !hex.test(digest) || !previous || !(previous === 'new' || hex.test(previous)) || extra.length)
  throw Error('Expected SETTINGS.json BUNDLE_DIR MANIFEST_SHA256 new|EXPECTED_HEAD_REVISION');
const { endpoint, repository, scope, volume, minimumAvailableBytes } = JSON.parse(await readFile(settings, 'utf8'));
if (typeof endpoint !== 'string' || !/^http:\/\/127\.0\.0\.1:\d+\/[\w-]+$/.test(endpoint) ||
    typeof repository !== 'string' || !repository.trim() || typeof scope !== 'string' || !scope.trim())
  throw Error('Expected a private loopback dataset and an explicit repository and scope');
const db = new Dataset(endpoint);
const checkSpace = await fusekiVolumeGuard(volume, minimumAvailableBytes);
await checkSpace();
const staged = await stageFusekiBundle(db, bundle, digest, undefined, { repository, checkSpace });
const revision = await new FusekiPublications(db, repository, scope).publish(staged.snapshotId, staged.evidenceDigest,
  previous === 'new' ? null : previous, checkSpace);
console.log(JSON.stringify({ ...staged, revision }));
