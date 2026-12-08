// Source-checkout operator entry point for the internal Fuseki backend.
import { readFile } from 'node:fs/promises';
import { FusekiHistoryBudget } from '../../src/storage/fuseki/history-budget.js';
import { parseHistoryChoice } from '../../src/storage/retention/history-policy.js';
import { FusekiDataset as Dataset } from '../../src/storage/fuseki/connection.js';

const [command, endpoint, policyFile, ...extra] = process.argv.slice(2);
if (!['preview', 'maintain'].includes(command ?? '') || !policyFile || extra.length ||
    !endpoint || !/^http:\/\/127\.0\.0\.1:\d+\/[\w-]+$/.test(endpoint)) {
  throw Error('Expected preview|maintain http://127.0.0.1:PORT/DATASET POLICY.json');
}
const policy = parseHistoryChoice(JSON.parse(await readFile(policyFile, 'utf8')));
const budget = new FusekiHistoryBudget(new Dataset(endpoint));
console.log(JSON.stringify(command === 'preview' ? await budget.preview(policy) : await budget.maintain(policy), null, 2));
