import { stageFusekiBundle } from '../../src/application/delivery/fuseki.js';
import { FusekiDataset as Dataset } from '../../src/storage/fuseki/connection.js';

const [endpoint, input, digest] = process.argv.slice(2);
const db = new Dataset(endpoint!);
let committed = 0;
await stageFusekiBundle({
  rows: q => db.rows(q),
  async update(q) {
    if (!q.includes('<urn:weftlet:import:part> "facts-')) return db.update(q);
    // Replay the former one-checkpoint transaction boundary. Literal newlines
    // inside user strings are escaped by the writer, including in record text.
    for (const operation of q.split(/;\n(?=INSERT \{)/)) {
      await db.update(operation);
      if (++committed === 2) {
        process.send!('two committed fact batches');
        await new Promise(() => { setInterval(() => {}, 60000); });
      }
    }
  }
}, input!, digest!);
