import { ImportJournal } from '../../src/storage/fuseki/import-journal.js';
import { generation } from '../../src/storage/fuseki/publication.js';
import { FusekiDataset as Dataset } from '../../src/storage/fuseki/connection.js';

const [endpoint, repository, snapshot] = process.argv.slice(2);
const graph = generation(repository!, snapshot!);
const db = new Dataset(endpoint!);
let failRenewal = true;
const connection = { rows: (q: string) => db.rows(q), async update(q: string) {
  if (failRenewal && q.includes('AS ?next')) {
    failRenewal = false;
    throw Error('Simulated transient renewal outage');
  }
  await db.update(q);
} };
const journal = new ImportJournal(connection, graph, 'c'.repeat(64), 'd'.repeat(64));
await journal.open();
const writer = await journal.acquireWriter(3);
await journal.write('data', `GRAPH ${graph} { ${graph} <urn:fixture:data> "staged" }`, writer);
process.send!('holding partial import');
process.on('message', () => {}); // Keep this writer alive until the parent kills it.
