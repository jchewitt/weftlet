import { stageFusekiBundle } from '../../src/application/delivery/fuseki.js';
import { FusekiDataset as Dataset } from '../../src/storage/fuseki/connection.js';

const [endpoint, input, digest] = process.argv.slice(2);
const db = new Dataset(endpoint!);
let committed = 0;
await stageFusekiBundle({
  rows: q => db.rows(q),
  async update(q) {
    await db.update(q);
    if (q.includes('<urn:weftlet:import:part> "facts-') && ++committed === 2) {
      process.send!('two committed fact batches');
      // Parent checks live readers and then kills this process before the caller receives an acknowledgement.
      await new Promise(() => { setInterval(() => {}, 60000); });
    }
  }
}, input!, digest!);
