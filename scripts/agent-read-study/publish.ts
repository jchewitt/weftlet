// Compatibility entry point for the original source-checkout operator procedure.
import { runHostedPublication } from '../../src/interfaces/hosted-publication.js';
const [settings, bundle, digest, previous, ...extra] = process.argv.slice(2);
if (!settings || !bundle || !digest || !previous || extra.length)
  throw Error('Expected SETTINGS.json BUNDLE_DIR MANIFEST_SHA256 new|EXPECTED_HEAD_REVISION');
await runHostedPublication(['hosted', 'publish', '--settings', settings, '--bundle', bundle,
  '--expect-digest', digest, '--expect-head', previous]);
