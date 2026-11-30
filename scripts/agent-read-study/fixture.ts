import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { relationshipRetrievalProject } from '../../tests/fixtures/relationship-retrieval-project.js';
import { createContextGraphApplication } from '../../src/application/application.js';

const grammar = String.raw`
export function createSemanticExtractor() {
  return { identity: 'study-queue-owner:1', async extract(source) {
    const assertions = [];
    for (const [i,line] of source.content.split('\n').entries()) {
      const m = /^The (\w+) workflow (emits|consumes) the ([\w-]+) contract\.$/.exec(line);
      if (m) assertions.push({ subject: { id:'workflow:'+m[1], kind:'Workflow', label:m[1] },
        predicate:m[2], object:{ id:'contract:'+m[3], kind:'Contract', label:m[3] },
        citation:{startLine:i+1,endLine:i+1}, confidence:1 });
    }
    return { parsed:{assertions, diagnostics:[], oml:''}, rawModelOutput:JSON.stringify({assertions}) };
  }};
}`;

export async function buildPair(fixture: Awaited<ReturnType<typeof relationshipRetrievalProject>>, larger: boolean) {
  const { root, git } = fixture;
  const configPath = join(root, 'context-graph.config.json');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  config.semantic.providerIdentity = 'study-queue-owner:1';
  await writeFile(configPath, JSON.stringify(config));
  await writeFile(join(root, 'provider.mjs'), grammar);
  const producer = 'docs/analysis.md',
    consumer = 'docs/delivery.md';
  const owner = (contract: string) =>
    [
      '# Delivery owner',
      'The dispatch workflow consumes the ' + contract + ' contract.',
      '[Process job](../src/delivery/worker.ts#weftlet-symbol=processJob "weftlet:implementedBy workflow:dispatch")',
      ''
    ].join('\n');
  await writeFile(
    join(root, producer),
    [
      '# Analysis owner',
      'The publish workflow emits the analysis-ready contract.',
      '[Enqueue](../src/analysis/producer.ts#weftlet-symbol=publish "weftlet:implementedBy workflow:publish")',
      ''
    ].join('\n')
  );
  await writeFile(join(root, consumer), owner('analysis-ready'));
  const queueName = (domain: string, channel: string) =>
    writeFile(
      join(root, 'src', domain, 'queue.ts'),
      fixture.files['src/' + domain + '/queue.ts']!.replace('public:' + domain, channel)
    );
  await queueName('analysis', 'analysis-ready');
  await queueName('delivery', 'analysis-ready');
  const commit = async (message: string) => {
    await git('add', '.');
    await git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      message
    );
  };
  if (larger) {
    // Add indexed callers and local competition around the original anchor, preserving the same owner and query.
    for (const domain of ['analysis', 'delivery', 'learning']) {
      const producerSource = fixture.files['src/' + domain + '/producer.ts']!;
      const callerSource = "import { publish as upstream } from './producer.js';\n" +
        producerSource.replace('function publish(', 'function dispatch(').replace('value: evaluate(value)', 'value: upstream(evaluate(value)).job.value');
      for (let i = 0; i < 4; i++) await writeFile(join(root, 'src', domain, 'dispatch-' + i + '.ts'), callerSource);
    }
  }
  await commit('Bind the public analysis and delivery workflows across a queue');
  const app = await createContextGraphApplication(configPath);
  const a = await app.hydrator.hydrate({ ref: 'HEAD', headName: 'default' });
  // The successor changes a real symbol body and the downstream owner's contract.
  const path = 'src/analysis/producer.ts';
  const updated = fixture.files[path]!.replace('evaluate(value)', 'evaluate(value + 1)');
  assert.notEqual(updated, fixture.files[path]);
  await writeFile(join(root, path), updated);
  await writeFile(join(root, consumer), owner('delivery-ready'));
  await queueName('delivery', 'delivery-ready');
  await commit('Revise producer and move delivery to another contract');
  const b = await app.hydrator.hydrate({ ref: 'HEAD', headName: 'default' });
  assert.equal(b.semanticReused, 2);
  return { app, snapshots: [a.snapshot, b.snapshot] as const };
}
