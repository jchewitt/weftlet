import assert from 'node:assert/strict';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { execFile, fork } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type {
  ContextPack,
  GraphFactDetail,
  GraphCatalog,
  GraphNeighborhood,
  GraphPaths,
  GraphPathsRequest,
  GraphSnapshot,
  ImpactScanRequest
} from '@weftlet/core';
import { relationshipRetrievalProject } from '../../tests/fixtures/relationship-retrieval-project.js';
import { SnapshotIndexReader } from '../../src/graph/snapshot-index.js';
import { SnapshotImpactQueryService } from '../../src/graph/query.js';
import { SnapshotGraphPathService } from '../../src/graph/paths.js';
import { SnapshotGraphExplorationService } from '../../src/graph/neighborhood.js';
import { SnapshotGraphDiscoveryService } from '../../src/graph/discovery.js';
import { parseImpactScanRequest } from '../../src/graph/impact-request.js';
import { checkDeadWriter, checkRetention } from './retention-controls.js';
import { checkLargeMetadata } from './metadata-controls.js';
import { checkImportControls } from './import-controls.js';
import { exportSnapshot } from '../../src/application/delivery/export.js';
import { stageFusekiBundle } from '../../src/application/delivery/fuseki.js';
import { importFusekiGeneration } from '../../src/storage/fuseki/import.js';
import { withServer } from './restored-clients.js';
import { createGraphReadClient } from '../../src/infrastructure/graph-read-client.js';
import { buildPair } from './fixture.js';
import { FusekiDataset as Dataset } from '../../src/storage/fuseki/connection.js';
import { GenerationReader } from '../../src/application/fuseki/reader.js';
import { FusekiPublications, generation } from '../../src/storage/fuseki/publication.js';

const wire = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const handle = (snapshot: GraphSnapshot) => generation(snapshot.manifest.repositoryId, snapshot.manifest.snapshotId);
async function connect(endpoint: string, expected: GraphSnapshot, explicitPin?: string) {
  // The deployment fixes the repository and scope for every client of this process.
  const server = fork(resolve('scripts/agent-read-study/serve.ts'), [endpoint, expected.manifest.repositoryId, 'default', ...(explicitPin ? [explicitPin] : [])], {
    execArgv: ['--import', 'tsx'],
    stdio: ['ignore', 'ignore', 'inherit', 'ipc']
  });
  const done = once(server, 'exit');
  const reply = () =>
    Promise.race([
      once(server, 'message').then(([value]) => value),
      done.then(() => {
        throw Error('Study reader exited');
      })
    ]);
  const stop = async () => {
    if (server.connected) server.disconnect();
    await done;
  };
  const agent = new Client({ name: 'agent-read-gate', version: '1' });
  try {
    const { url, snapshot, digest } = await reply();
    assert.equal(snapshot, expected.manifest.snapshotId);
    assert.equal(digest, expected.manifest.contentDigest);
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [resolve('dist/mcp.js'), '--graph-url', url, '--snapshot', snapshot, '--content-digest', digest],
      stderr: 'pipe'
    });
    await agent.connect(transport);
    return {
      url,
      close: async () => {
        try {
          await agent.close();
        } finally {
          await stop();
        }
      },
      stats: async () => {
        const result = reply();
        server.send('stats');
        return (await result) as GenerationReader['records'] & { queryBytes: number };
      },
      async tool<T>(name: string, params: object): Promise<T> {
        const result = await agent.callTool({ name, arguments: { ...params } });
        const content = result.content as { text: string }[];
        if (result.isError) throw Error(content[0]?.text);
        return JSON.parse(content[1]!.text);
      }
    };
  } catch (error) {
    await agent.close();
    await stop();
    throw error;
  }
}

async function run(endpoint: string, larger: boolean) {
  const db = new Dataset(endpoint);
  const fixture = await relationshipRetrievalProject();
  const work = await mkdtemp(join(tmpdir(), 'weftlet-agent-read-'));
  try {
    const {
      app,
      snapshots: [a, b]
    } = await buildPair(fixture, larger);
    const store = app.snapshotStore;
    const indexes = new SnapshotIndexReader(store);
    const discovery = new SnapshotGraphDiscoveryService(store, indexes);
    const paths = new SnapshotGraphPathService(store, indexes);
    const neighbors = new SnapshotGraphExplorationService(store, indexes);
    assert.equal((await db.rows('SELECT * WHERE { { ?s ?p ?o } UNION { GRAPH ?g { ?s ?p ?o } } } LIMIT 1')).length, 0,
      'The destructive qualification requires a fresh disposable database');
    await checkRetention(db);
    await checkDeadWriter(db);
    await checkImportControls(db);
    await checkLargeMetadata(db, work);
    const indexA = await indexes.read(a.manifest.snapshotId);
    const catalogA = await discovery.catalog({ snapshotId: a.manifest.snapshotId });
    await importFusekiGeneration(db, indexA, catalogA);
    const symbol = a.facts.find(
      (f) => f.subject.id === 'workflow:publish' && f.predicate === 'implementedBy' && f.object.kind === 'CodeSymbol'
    )?.object.id;
    assert.ok(symbol, 'Expected the owner document to bind the changed producer symbol');
    const repository = a.manifest.repositoryId;
    const publications = new FusekiPublications(db, repository, 'default');
    const snapA = a.manifest.snapshotId, snapB = b.manifest.snapshotId;
    const digestA = (await indexes.read(snapA)).digest, digestB = (await indexes.read(snapB)).digest;
    await assert.rejects(GenerationReader.open(db, repository, 'default', snapB), /Unknown published/);
    const lostReply = new FusekiPublications({
      rows: query => db.rows(query),
      async update(statement) {
        await db.update(statement);
        throw Error('Simulated lost commit acknowledgement');
      }
    }, repository, 'default');
    await assert.rejects(lostReply.publish(snapA, digestA, null), /lost commit acknowledgement/);
    const first = await publications.publish(snapA, digestA, null);
    // A published generation from the earlier layout has the same evidence and seal but no import journal.
    await db.update(`DELETE { GRAPH <urn:weftlet:publication:v1> { ${handle(a)} ?p ?o } } WHERE {
      GRAPH <urn:weftlet:publication:v1> { VALUES ?p { <urn:weftlet:import:input> <urn:weftlet:import:complete> <urn:weftlet:import:part> }
        ${handle(a)} ?p ?o } }`);
    await assert.rejects(importFusekiGeneration(db, indexA, catalogA), /different or unmanaged/);
    assert.equal(await publications.publish(snapA, digestA, null), first);
    await assert.rejects(publications.publish(snapA, '0'.repeat(64), first), /Publication conflict/);
    assert.equal((await publications.resolve()).revision, first);
    await assert.rejects(GenerationReader.open(db, repository, 'other', snapA), /Unknown published/);
    await assert.rejects(GenerationReader.open(db, 'public/other', 'default', snapA), /Unknown published/);
    await assert.rejects(new FusekiPublications(db, 'public/other', 'default').publish(snapA, digestA, null), /Publication conflict/);
    // Even a dangling second head must be detected before joining to its receipt.
    const extraHead = `GRAPH <urn:weftlet:publication:v1> { ?scope <urn:weftlet:publication:head> <urn:weftlet:invalid-head> }`;
    const sourceHead = `GRAPH <urn:weftlet:publication:v1> { ?scope <urn:weftlet:publication:head> <urn:weftlet:publication:revision:${first}> }`;
    await db.update(`INSERT { ${extraHead} } WHERE { ${sourceHead} }`);
    await assert.rejects(publications.resolve(), /Unknown published|ambiguous/);
    await assert.rejects(publications.publish(snapA, digestA, first), /Publication conflict/);
    await db.update(`DELETE { ${extraHead} } WHERE { ${sourceHead} }`);
    const client = await connect(endpoint, a);
    try {
      const snapshotId = a.manifest.snapshotId;
      const query: ImpactScanRequest = { snapshotId, symbols: [symbol], maxDepth: 3, maxFacts: 12 };
      const oracle = async (q: ImpactScanRequest) =>
        wire(SnapshotImpactQueryService.scanIndex(await indexes.read(q.snapshotId!), parseImpactScanRequest(q)));
      const beforeFirst = await client.stats();
      const start = performance.now();
      const initial = await client.tool<ContextPack>('impact.scan', query);
      const firstImpactMs = Math.round(performance.now() - start);
      assert.deepEqual(initial, await oracle(query));
      const firstStats = await client.stats();
      const firstRead = firstStats.impact;
      if (larger) {
        assert.ok(a.facts.length > 15537);
        assert.ok(initial.exploration!.reachableFacts > 5185);
      }
      assert.equal(firstRead, initial.facts.length);
      const h = initial.exploration?.handoffs?.find(
        (h) => h.producerId === 'workflow:publish' && h.consumerId === 'workflow:dispatch'
      );
      assert.ok(h, 'Missing complete cross-domain handoff from the symbol anchor');
      assert.deepEqual(
        h.steps.map((step) => [initial.facts.find((f) => f.id === step.factId)?.predicate, step.direction]),
        [
          ['implementedBy', 'reverse'],
          ['emits', 'forward'],
          ['consumes', 'reverse'],
          ['implementedBy', 'forward']
        ]
      );
      assert.ok(initial.exploration?.continuation);
      const consumerFact = h.steps[2]!.factId;
      const proof = await client.tool<GraphFactDetail>('graph.fact', { factId: consumerFact });
      assert.deepEqual(proof, wire(await discovery.fact({ snapshotId, factId: consumerFact })));
      assert.equal(proof.fact?.provenance.path, 'docs/delivery.md');
      assert.equal(proof.fact.sourceAuthority, 'declared');
      assert.equal(proof.fact.extractionReview, 'unreviewed');
      const pathQuery = {
        snapshotId,
        fromNodeId: symbol,
        toNodeId: h.endpointId,
        direction: 'both' as const,
        predicates: ['implementedBy', 'emits', 'consumes'] as const,
        maxDepth: 4,
        maxPaths: 1,
        maxSteps: 2
      };
      let path = await client.tool<GraphPaths>('graph.paths', pathQuery);
      assert.deepEqual(path, wire(await paths.paths(pathQuery)));
      assert.ok(path.search.continuation);
      const indexB = await indexes.read(snapB);
      const catalogB = await discovery.catalog({ snapshotId: snapB });
      const transfer = join(work, 'successor');
      const bundle = await exportSnapshot(join(fixture.root, 'context-graph.config.json'), { snapshotId: snapB, output: transfer });
      await assert.rejects(stageFusekiBundle(db, transfer, '0'.repeat(64)), /manifest integrity mismatch/);
      const writer = fork(resolve('scripts/agent-read-study/interrupt-import.ts'), [endpoint, transfer, bundle.manifestSha256], {
        execArgv: ['--import', 'tsx'], stdio: ['ignore', 'ignore', 'inherit', 'ipc']
      });
      const stopped = once(writer, 'exit');
      try {
        const checkpoint = await Promise.race([once(writer, 'message').then(([msg]) => msg), stopped.then(() => {
          throw Error('Importer exited before the interruption point');
        })]);
        assert.equal(checkpoint, 'two committed fact batches');
        assert.deepEqual(await client.tool('impact.scan', query), initial);
        await assert.rejects(publications.publish(snapB, digestB, first), /Publication conflict/);
      } finally { writer.kill('SIGKILL'); await stopped; }
      assert.equal((await publications.resolve()).revision, first);
      await assert.rejects(publications.resolve(snapB), /Unknown published/);
      const fresh = new Dataset(endpoint);
      await assert.rejects(importFusekiGeneration(fresh, indexB, { ...catalogB, markdown: 'different projection' }),
        /different or unmanaged/);
      const resumedStage = await stageFusekiBundle(fresh, transfer, bundle.manifestSha256);
      const [overlap] = await db.rows(`SELECT (COUNT(DISTINCT ?body) AS ?total) WHERE {
        GRAPH ${handle(a)} { ?old w:payload ?body } GRAPH ${handle(b)} { ?new w:payload ?body } }`);
      const sharedBodies = Number(overlap?.total);
      assert.ok(sharedBodies > 0);
      assert.equal(resumedStage.reusedParts, 2);
      assert.ok(resumedStage.submittedParts > 0);
      assert.equal((await publications.resolve()).revision, first);
      await assert.rejects(publications.resolve(snapB), /Unknown published/);
      assert.equal((await stageFusekiBundle(fresh, transfer, bundle.manifestSha256)).alreadySealed, true);
      const racing = new FusekiPublications(db, repository, 'race');
      const outcomes = await Promise.allSettled([racing.publish(snapA, digestA, null), racing.publish(snapB, digestB, null)]);
      assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1);
      const loser = outcomes[0]!.status === 'fulfilled' ? snapB : snapA;
      await assert.rejects(racing.resolve(loser), /Unknown published/);
      assert.equal((await publications.resolve()).revision, first);
      // Only this transaction publishes B. A's reader, browser and MCP all keep their pin.
      const settings = join(work, 'hosted.json');
      await writeFile(settings, JSON.stringify({ repository, endpoint, scope: 'default' }));
      let second!: string;
      await withServer(resolve('dist/cli.js'), settings, ['--history-readers', '1'], '', async ready => {
        assert.equal(ready.snapshotId, snapA);
        const pinned = (s: GraphSnapshot) => createGraphReadClient({ baseUrl: ready.listenUrl,
          snapshotId: s.manifest.snapshotId, contentDigest: s.manifest.contentDigest });
        const main = pinned(a), review = pinned(b);
        const change = { ...query, snapshotId: snapB };
        await assert.rejects(review.scan(change), /Unknown published/);
        second = await publications.publish(snapB, digestB, first);
        const next = { ...query, continuation: initial.exploration.continuation };
        const pages = await Promise.all([main.scan(next), review.scan(change)]);
        assert.deepEqual(pages, [await oracle(next), await oracle(change)]);
        await assert.rejects(review.scan({ ...change, continuation: next.continuation }), /HTTP 400/);
        assert.equal((await (await fetch(ready.listenUrl + '/explorer.json')).json()).snapshot.snapshotId, snapA);
        const paths = [join(work, 'startup.json'), join(work, 'review.json')];
        await writeFile(paths[0]!, JSON.stringify(await discovery.fact({ snapshotId: snapA, factId: consumerFact })));
        await writeFile(paths[1]!, JSON.stringify(await discovery.fact({ snapshotId: snapB, factId: b.facts[0]!.id })));
        const { stdout } = await promisify(execFile)(process.execPath, [resolve('dist/cli.js'), 'hosted', 'check',
          '--graph-url', ready.listenUrl, '--reference', paths[0]!, '--reference', paths[1]!]);
        assert.equal(JSON.parse(stdout).passed, 2);
        console.log('Shared reader kept A pinned while B became available, with distinct impact results and cursors.');
      });
      // A delayed retry of A returns its original receipt and leaves B current.
      assert.equal(await publications.publish(snapA, digestA, null), first);
      assert.equal((await publications.resolve()).revision, second);
      const newClient = await connect(endpoint, b);
      try {
        const current = { ...query, snapshotId: b.manifest.snapshotId };
        const currentPage = await newClient.tool<ContextPack>('impact.scan', current);
        assert.deepEqual(currentPage, await oracle(current));
        assert.ok(!currentPage.exploration?.handoffs?.some((item) => item.consumerId === 'workflow:dispatch'));
        await assert.rejects(
          newClient.tool('impact.scan', { ...current, continuation: initial.exploration.continuation }),
          /HTTP 400/
        );
        assert.equal(
          (await newClient.tool<GraphFactDetail>('graph.fact', { factId: consumerFact })).status,
          'absent-from-snapshot'
        );
      } finally {
        await newClient.close();
      }
      const next = { ...query, continuation: initial.exploration.continuation };
      const before = await client.stats();
      const concurrentStart = performance.now();
      const parallel = await Promise.all([client.tool('impact.scan', next), client.tool('impact.scan', query)]);
      const concurrentMs = Math.round(performance.now() - concurrentStart);
      const after = await client.stats();
      assert.equal(after.rankBlocks, before.rankBlocks);
      assert.equal(after.impact - before.impact, 24);
      assert.deepEqual(parallel, [await oracle(next), initial]);
      assert.deepEqual(await client.tool('impact.scan', next), await oracle(next));
      let pages = 1;
      while (!path.paths.length && path.search.continuation && pages < 30) {
        const q: GraphPathsRequest = { ...pathQuery, continuation: path.search.continuation };
        path = await client.tool<GraphPaths>('graph.paths', q);
        assert.deepEqual(path, wire(await paths.paths(q)));
        pages++;
      }
      assert.deepEqual(
        path.paths[0]?.factIds,
        h.steps.map((s) => s.factId)
      );
      const resumed = await connect(endpoint, a, snapA);
      try {
        const coldPair = await Promise.all([resumed.tool('impact.scan', next), resumed.tool('impact.scan', query)]);
        assert.deepEqual(coldPair, [await oracle(next), initial]);
        const coldStats = await resumed.stats();
        assert.equal(coldStats.rankBlocks, firstStats.rankBlocks);
        assert.equal(coldStats.impact, 24);
      } finally {
        await resumed.close();
      }
      const pathReads = (await client.stats()).paths;
      assert.equal(pathReads, h.steps.length);
      const args = { ...h.followUp.arguments, maxFacts: 30 };
      const follow = await client.tool<GraphNeighborhood>('graph.neighbors', args);
      assert.deepEqual(follow, wire(await neighbors.neighbors(args)));
      assert.ok(follow.facts.some((f) => f.id === consumerFact));
      const browser = await chromium.launch({
        executablePath: process.env.WEFTLET_BROWSER_EXECUTABLE,
        chromiumSandbox: true
      });
      try {
        const page = await browser.newPage();
        await page.goto(client.url);
        await page.waitForFunction(() => document.querySelector('#status')?.textContent?.includes('enter a node'));
        const response = page.waitForResponse((r) => {
          if (r.request().method() !== 'POST') return false;
          const { method, params } = r.request().postDataJSON();
          return method === 'graph.neighbors' && params.nodeId === h.consumerId && params.maxFacts === args.maxFacts;
        });
        await page.locator('#related button').filter({ hasText: 'dispatch' }).first().click();
        const viewed = await (await response).json();
        assert.deepEqual(viewed, follow);
        const detail = page.locator('details[data-fact-id="' + consumerFact + '"]');
        await page.locator('.relationship-group').filter({ has: detail }).locator(':scope > summary').click();
        await detail.locator(':scope > summary').click();
        await detail.getByText('Full saved assertion', { exact: true }).click();
        assert.deepEqual(JSON.parse(await detail.locator('pre').innerText()), proof.fact);
      } finally {
        await browser.close();
      }
      // Qualify all navigation facets and exactly reproduce the filesystem continuations.
      for (const view of ['intent', 'contracts', 'implementation', 'evidence', 'all'] as const) {
        const q = { snapshotId, view, maxNodes: 3 };
        const firstPage = await client.tool<GraphCatalog>('graph.catalog', q);
        assert.deepEqual(firstPage, wire(await discovery.catalog(q)));
        const continuation = firstPage.selection.continuation;
        if (continuation) {
          assert.deepEqual(await client.tool('graph.catalog', { ...q, continuation }),
            wire(await discovery.catalog({ ...q, continuation })));
          await assert.rejects(client.tool('graph.catalog', { ...q, search: 'changed', continuation }), /HTTP 400/);
        }
      }
      for (const search of ['dispatch', 'docs/delivery.md', 'missing-public-search']) {
        const q = { snapshotId, view: 'all' as const, search, maxNodes: 7 };
        assert.deepEqual(await client.tool('graph.catalog', q), wire(await discovery.catalog(q)));
      }
      const absent = { ...query, symbols: ['code:symbol:unknown-fixture-anchor'] };
      const missing = await client.tool<ContextPack>('impact.scan', absent);
      assert.deepEqual(missing, await oracle(absent));
      assert.equal(missing.facts.length, 0);
      assert.ok(missing.diagnostics.missingIntent.items.length);
      assert.match(consumerFact, /^[0-9a-f]{64}$/);
      // Roll back and advance on the separate racing scope while preserving its receipt chain.
      const initialRaceHead = await racing.resolve();
      const nextId = initialRaceHead.graph === handle(a) ? snapB : snapA;
      const nextDigest = nextId === snapA ? digestA : digestB;
      const move = await racing.publish(nextId, nextDigest, initialRaceHead.revision!);
      const backId = nextId === snapA ? snapB : snapA;
      const rollback = await racing.publish(backId, initialRaceHead.evidenceDigest, move);
      assert.notEqual(rollback, initialRaceHead.revision);
      await assert.rejects(racing.publish(backId, initialRaceHead.evidenceDigest, initialRaceHead.revision!), /Publication conflict/);
      assert.equal(await racing.publish(nextId, nextDigest, initialRaceHead.revision!), move);
      assert.equal((await racing.resolve()).revision, rollback);
      const storedDigest = `GRAPH ${handle(a)} { ${handle(a)} w:digest "${digestA}" }`;
      await db.update(`DELETE DATA { ${storedDigest} }`);
      assert.equal((await fetch(client.url + '/explorer.json')).status, 400);
      await db.update(`INSERT DATA { ${storedDigest} }`);
      assert.equal((await fetch(client.url + '/explorer.json')).status, 200);
      const triple = `GRAPH ${handle(a)} { ?s ?p ?o }`;
      const membership = `GRAPH ${handle(a)} { <urn:weftlet:study:fact:${consumerFact}> w:payload ?b }`;
      const endpoints = membership + ' ?b rdf:subject ?s ; rdf:predicate ?p ; rdf:object ?o .';
      await db.update(`DELETE { ${triple} } WHERE { ${endpoints} }`);
      await assert.rejects(client.tool('graph.paths', pathQuery), /HTTP 400/);
      await db.update(`INSERT { ${triple} } WHERE { ${endpoints} }`);
      assert.deepEqual(await client.tool('graph.paths', pathQuery), wire(await paths.paths(pathQuery)));
      await db.update(`DELETE { ?b w:record ?record } WHERE { ${membership} ?b w:record ?record }`);
      await assert.rejects(client.tool('graph.fact', { factId: consumerFact }), /HTTP 503.*comparison/);
      assert.equal((await fetch(client.url + '/explorer.json')).status, 200);
      await db.update(`DELETE DATA { GRAPH <urn:weftlet:publication:v1> {
        ${handle(a)} <urn:weftlet:publication:verifiedDigest> "${digestA}" } }`);
      assert.equal((await fetch(client.url + '/explorer.json')).status, 400);
      console.log(
        JSON.stringify(
          {
            snapshots: [a, b].map((s) => ({ facts: s.facts.length, commit: s.manifest.commitSha })),
            reachable: initial.exploration.reachableFacts,
            resumedStage, sharedBodies,
            firstImpactPayloads: firstRead,
            firstImpactMs,
            rankBase64Bytes: firstStats.rankBase64Bytes,
            rankBlocks: firstStats.rankBlocks,
            firstQueryResponseBytes: firstStats.queryBytes - beforeFirst.queryBytes,
            concurrentMs,
            concurrentQueryResponseBytes: after.queryBytes - before.queryBytes,
            pathPages: pages,
            pathPayloads: pathReads,
            proofSteps: h.steps.length,
            consumerCitation: proof.fact.provenance.path,
            viewerFactVerified: true
          },
          null,
          2
        )
      );
    } finally {
      await client.close();
    }
  } finally {
    await rm(work, { recursive: true, force: true });
    await rm(fixture.root, { recursive: true, force: true });
  }
}
const endpoint = process.argv[2];
if (!endpoint || !/^http:\/\/127\.0\.0\.1:\d+\/study$/.test(endpoint))
  throw Error('Use a fresh disposable loopback /study dataset');
if (process.argv.length > 4 || (process.argv[3] && process.argv[3] !== '--larger'))
  throw Error('Expected optional --larger');
await run(endpoint, process.argv[3] === '--larger');
