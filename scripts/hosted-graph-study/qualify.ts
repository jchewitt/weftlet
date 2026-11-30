// Run only against a fresh disposable Fuseki dataset with the distribution built.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { chromium } from 'playwright-core';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { graphPredicates, type GraphNeighborsRequest } from '@weftlet/core';
import { explorerFixture } from '../../examples/explorer/fixture.js';
import { FileSnapshotStore } from '../../src/storage/storage.js';
import { SnapshotIndexReader } from '../../src/graph/snapshot-index.js';
import { SnapshotGraphDiscoveryService } from '../../src/graph/discovery.js';
import { SnapshotGraphExplorationService } from '../../src/graph/neighborhood.js';
import { snapshotContext } from '../../src/graph/snapshot-context.js';
import { selectDiagnostics } from '../../src/graph/diagnostics.js';
import { RdfEvidenceGraph } from '../../src/graph/rdf.js';
import { factIri } from '../../src/graph/rdf-records.js';
import { createGraphReadClient } from '../../src/infrastructure/graph-read-client.js';
import { orderKey } from './rdf-reader.js';

async function qualify(args: readonly string[]) {
  const [mode, location] = args.length === 1 ? ['--fuseki', args[0]] : args;
  assert.ok(location && ['--fuseki', '--export-fixture', '--query'].includes(mode!));
  const root = await mkdtemp(join(tmpdir(), 'weftlet-hosted-read-study-'));
  try {
    const snapshot = explorerFixture(300, true), store = new FileSnapshotStore(root);
    await store.write(snapshot);
    const snapshotId = snapshot.manifest.snapshotId, indexes = new SnapshotIndexReader(store), index = await indexes.read(snapshotId);
    const local = new SnapshotGraphExplorationService(store, indexes), discovery = new SnapshotGraphDiscoveryService(store, indexes);
    const proof = { unresolved: snapshot.unresolved, diagnostics: snapshot.diagnostics };
    const context = { diagnostics: proof, code: index.code, catalog: await discovery.catalog({snapshotId}),
      metadata: {version: 1, mode: 'hosted', snapshot: snapshotContext(snapshot.manifest), evidenceDigest: index.digest,
        repositoryId: snapshot.manifest.repositoryId, diagnostics: selectDiagnostics(proof, {}, [], [], []), capabilities: { paths: false, search: false }, predicates: graphPredicates } };
    const stage = await mkdtemp(join(root, 'receipt-')), receipt = join(stage, 'receipt.json');
    await writeFile(receipt, JSON.stringify(context));
    const cg = 'https://context-graph.dev/record#';
    const projection = snapshot.facts.map(f => `<${factIri(f.id)}> <${cg}studyOrder> "${orderKey(f.id)}" .\n`).join('');
    const rdf = await new RdfEvidenceGraph(snapshot).serialize();
    const dataset = rdf + projection + `<urn:weftlet:study:generation> <${cg}readDigest> "${index.digest}" .\n`;
    if (mode === '--export-fixture') {
      await writeFile(location, dataset, { flag: 'wx' });
      return;
    }
    const endpoint = new URL(location);
    assert.equal(endpoint.hostname, '127.0.0.1');
    assert.equal(endpoint.protocol, 'http:');
    const queryUrl = mode === '--query' ? endpoint.href : endpoint.href + '/query';
    if (mode === '--fuseki') {
      const empty = await fetch(queryUrl, { method: 'POST', headers: { 'Content-Type': 'application/sparql-query', Accept: 'application/sparql-results+json' },
        body: 'ASK { { ?s ?p ?o } UNION { GRAPH ?g { ?s ?p ?o } } }' });
      assert.equal((await empty.json()).boolean, false, 'Use a fresh disposable dataset');
      const loaded = await fetch(endpoint, { method: 'POST', redirect: 'error',
        headers: { 'Content-Type':'application/n-quads' }, body: dataset });
      assert.ok(loaded.ok, 'Fuseki import failed');
    }
    const query: GraphNeighborsRequest = {snapshotId, nodeId:'workflow:reserve', maxFacts:1};
    const expected = JSON.parse(JSON.stringify(await local.neighbors(query)));
    assert.ok(expected.selection.continuation);
    const browser = await chromium.launch({ executablePath: process.env.WEFTLET_BROWSER_EXECUTABLE, chromiumSandbox: true });
    try {
      let cursor: string | undefined;
      for (let i=0; i<2; i++) {
        const server = spawn(process.execPath, ['--import','tsx',resolve('scripts/hosted-graph-study/serve.ts'), queryUrl, receipt],
          {stdio:['ignore','pipe','inherit','ipc']});
        const done = once(server,'exit');
        let reads: { queries: number; records: number; largestRecordPage: number } | undefined;
        server.on('message', value => { reads = value as typeof reads; });
        const lines = createInterface({input:server.stdout!});
        try {
          const [url] = await Promise.race([once(lines,'line'), done.then(() => {throw Error('API startup failed');})]);
          const client = createGraphReadClient({baseUrl:url, snapshotId});
          assert.deepEqual(await client.neighbors(query), expected);
          if (cursor) {
            const next = {...query,continuation:cursor};
            assert.deepEqual(await client.neighbors(next),JSON.parse(JSON.stringify(await local.neighbors(next))));
          }
          cursor = expected.selection.continuation;
          for (const request of [{...query,direction:'incoming' as const}, {...query,predicates:['routesThrough' as const]},
            {...query,nodeId:'absent'}, {...query,predicates:['calls' as const]}]) {
            assert.deepEqual(await client.neighbors(request), JSON.parse(JSON.stringify(await local.neighbors(request))));
          }
          assert.deepEqual(await client.fact({factId:expected.facts[0].id}), JSON.parse(JSON.stringify(await discovery.fact({snapshotId,factId:expected.facts[0].id}))));
          const page = await browser.newPage();
          await page.goto(url);
          await page.waitForFunction(() => document.querySelector('#status')?.textContent?.includes('enter a node'));
          const response = page.waitForResponse(r => {
            const body = r.request().postDataJSON(); return body?.method==='graph.neighbors' && body.params?.nodeId===query.nodeId;
          });
          await page.locator('#related button').filter({hasText:'Reserve inventory'}).first().click();
          const drill = await response, args = drill.request().postDataJSON().params;
          const pageData = await drill.json();
          assert.deepEqual(pageData,JSON.parse(JSON.stringify(await local.neighbors(args))));
          await page.waitForFunction(() => document.querySelector('#scope')?.textContent==='Reserve inventory');
          await page.close();
          const agent = new Client({name:'fuseki-qualification',version:'1'});
          const transport = new StdioClientTransport({command:process.execPath,args:[resolve('dist/mcp.js'),'--graph-url',url,'--snapshot',snapshotId],stderr:'pipe'});
          try {
            await agent.connect(transport);
            const result = await agent.callTool({name:'graph.neighbors',arguments:args});
            assert.ok(!result.isError);
            assert.deepEqual(JSON.parse((result.content as {text:string}[])[1]!.text),pageData);
          } finally { await agent.close(); await transport.close(); }
        } finally { lines.close(); server.kill(); await done; }
        assert.ok(reads && reads.queries > 0 && reads.records > 0 && reads.largestRecordPage <= 60);
        console.log(JSON.stringify({ apiProcess: i + 1, ...reads, snapshotFacts: snapshot.facts.length }));
      }
      console.log('Two independent API processes served matching viewer and MCP neighborhoods; the pinned continuation survived restart.');
    } finally { await browser.close(); }
  } finally { await rm(root,{recursive:true,force:true}); }
}

await qualify(process.argv.slice(2));
