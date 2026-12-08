import { startExplorerServer } from '../../src/visualization/explorer-server.js';
import { Dataset, GenerationReader } from './reader.js';

const [endpoint, repository, scope, pin] = process.argv.slice(2);
const reader = await GenerationReader.open(new Dataset(endpoint!), repository!, scope!, pin);
const api = await startExplorerServer(reader.service(), { port: 0 });
process.on('message', (message) => {
  if (message === 'stats') process.send?.({ ...reader.records, queryBytes: reader.db.readBytes });
});
process.on('disconnect', async () => { await api.close(); await reader.close(); });
process.send?.({
  url: api.url,
  snapshot: reader.saved.manifest.snapshotId,
  digest: reader.saved.manifest.contentDigest
});
