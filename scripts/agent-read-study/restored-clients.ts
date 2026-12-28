import { expireFixtureGrant } from './retention-controls.js';
import { FusekiDataset } from '../../src/storage/fuseki/connection.js';
import { generation } from '../../src/storage/fuseki/publication.js';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { once } from 'node:events';
import { request } from 'node:http';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { createGraphReadClient } from '../../src/infrastructure/graph-read-client.js';
import { chromium } from 'playwright-core';
import type { GraphFact } from '@weftlet/core';

export async function withServer(cli: string, settings: string, args: string[], token: string,
  check: (ready: { listenUrl: string; snapshotId: string; contentDigest: string }) => Promise<void>) {
  const child = spawn(process.execPath, [cli, 'hosted', 'serve', '--settings', settings, '--port', '0', ...args],
    { cwd: dirname(settings), env: { ...process.env, WEFTLET_VIEWER_TOKEN: token }, stdio: ['ignore', 'pipe', 'inherit'] });
  const done = once(child, 'exit');
  const lines = createInterface({ input: child.stdout! });
  try {
    const [line] = await Promise.race([once(lines, 'line'), done.then(() => { throw Error('Installed hosted service exited before startup'); })]);
    await check(JSON.parse(line));
  } finally {
    lines.close(); child.kill('SIGTERM'); await done;
  }
}

/** Restart the installed service in an independent host directory and recover exact client evidence. */
export async function checkRestoredClients(endpoint: string, repository: string, scope: string, settings: string, contentDigest: string, expected: GraphFact,
  historical: { proof: GraphFact; contentDigest: string }) {
  const cli = process.env.WEFTLET_QUALIFIED_CLI!;
  const token = randomBytes(32).toString('hex');
  await writeFile(settings, JSON.stringify({ endpoint, repository, scope }), { flag: 'wx' });
  await withServer(cli, settings, ['--public-origin', 'https://graph.example.org', '--snapshot', expected.snapshotId], token, async ready => {
    // Model the TLS proxy's internal loopback hop with the real public Host.
    const proxy = (path: string, authorized = false, body?: string) => new Promise<number>((ok, fail) => {
      const req = request(ready.listenUrl + path, { method: body ? 'POST' : 'GET',
        headers: { Host: 'graph.example.org', 'Content-Type': 'application/json',
          ...(authorized ? { Authorization: 'Bearer ' + token } : {}) } }, response => {
        response.resume(); ok(response.statusCode!);
      });
      req.on('error', fail); req.end(body);
    });
    for (const route of ['/', '/readyz', '/explorer.json', '/assets/app.js', '/api/v1/query'])
      assert.equal(await proxy(route), 401);
    assert.equal(await proxy('/explorer.json', true), 200);
    assert.equal(await proxy('/readyz', true), 200);
    const query = (snapshotId: string) => JSON.stringify({ method: 'graph.fact', params: { snapshotId, factId: expected.id } });
    assert.equal(await proxy('/api/v1/query', true, query('other-scope')), 400);
    assert.equal(await proxy('/api/v1/query', true, query(expected.snapshotId)), 200);
  });
  await withServer(cli, settings, [], token, async ready => {
    assert.equal(ready.snapshotId, expected.snapshotId);
    assert.equal(ready.contentDigest, contentDigest);
    const foreign = createGraphReadClient({ baseUrl: ready.listenUrl, snapshotId: historical.proof.snapshotId });
    await assert.rejects(foreign.catalog(), /pinned snapshot/);
    await readClients(ready.listenUrl, cli, contentDigest, expected);
  });
  const historyArgs = ['--history-readers', '1'];
  await withServer(cli, settings, historyArgs, token, async ready => {
    const client = (snapshotId: string) => createGraphReadClient({ baseUrl: ready.listenUrl, snapshotId });
    await assert.rejects(client('A').catalog(), /retired/);
    await assert.rejects(client('absent').catalog(), /Unknown published/);
    const older = historical.proof;
    await Promise.all([
      readClients(ready.listenUrl, cli, contentDigest, expected, 'skip'),
      readClients(ready.listenUrl, cli, historical.contentDigest, older, 'explicit'),
    ]);
    // Replace the idle historical reader, then reopen it. The startup reader stays on E.
    assert.equal((await client('D').catalog()).snapshot.snapshotId, 'D');
    assert.deepEqual((await client(older.snapshotId).fact({ factId: older.id })).fact, older);
    assert.equal((await (await fetch(ready.listenUrl + '/explorer.json')).json()).snapshot.snapshotId, expected.snapshotId);
  });
  // Keep B pinned while E is head. Force both grants to expire on the isolated restored fixture.
  await withServer(cli, settings, [...historyArgs, '--snapshot', historical.proof.snapshotId], token, async ready => {
    const db = new FusekiDataset(endpoint);
    const older = historical.proof;
    const read = async (proof: GraphFact, digest: string) => {
      const client = createGraphReadClient({ baseUrl: ready.listenUrl, snapshotId: proof.snapshotId, contentDigest: digest });
      assert.deepEqual((await client.fact({ factId: proof.id })).fact, proof);
    };
    await read(expected, contentDigest);
    for (const proof of [older, expected]) await expireFixtureGrant(db, generation(repository, proof.snapshotId), 'reader');
    await Promise.all([read(older, historical.contentDigest), read(older, historical.contentDigest), read(expected, contentDigest)]);
    await expireFixtureGrant(db, generation(repository, older.snapshotId), 'reader');
    assert.deepEqual(await (await fetch(ready.listenUrl + '/readyz')).json(), { ready: true });
    assert.equal((await (await fetch(ready.listenUrl + '/explorer.json')).json()).snapshot.snapshotId, older.snapshotId);
  });
  const restricted = settings + '.review';
  await writeFile(restricted, JSON.stringify({ endpoint, repository, scope: 'review' }), { flag: 'wx' });
  await withServer(cli, restricted, historyArgs, token, async ready => {
    const other = createGraphReadClient({ baseUrl: ready.listenUrl, snapshotId: historical.proof.snapshotId });
    await assert.rejects(other.catalog(), /Unknown published/);
    assert.equal((await fetch(ready.listenUrl + '/explorer.json?snapshot=B')).status, 400);
  });
}

async function readClients(url: string, cli: string, contentDigest: string, expected: GraphFact, browserMode: 'default' | 'explicit' | 'skip' = 'default') {
  const agent = new Client({ name: 'recovery-qualification', version: '1' });
  try {
    await agent.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(dirname(cli), 'mcp.js'), '--graph-url', url, '--snapshot', expected.snapshotId, '--content-digest', contentDigest],
      stderr: 'pipe'
    }));
    const response = await agent.callTool({ name: 'graph.fact', arguments: { factId: expected.id } });
    assert.ok(!response.isError);
    const contents = response.content as { text: string }[];
    assert.deepEqual(JSON.parse(contents[1]!.text).fact, expected);

    if (browserMode === 'skip') return;
    const browser = await chromium.launch({ executablePath: process.env.WEFTLET_BROWSER_EXECUTABLE, chromiumSandbox: true });
    try {
      const page = await browser.newPage();
      await page.goto(browserMode === 'default' ? url : url + '/#snapshot=' + encodeURIComponent(expected.snapshotId));
      await page.waitForFunction(() => document.querySelector('#status')?.textContent?.includes('enter a node'));
      await page.locator('#related button').filter({ hasText: expected.subject.label }).first().click();
      await page.waitForFunction(label => document.querySelector('#scope')?.textContent === label, expected.subject.label);
      const detail = page.locator(`details[data-fact-id="${expected.id}"]`);
      await page.locator('.relationship-group').filter({ has: detail }).locator(':scope > summary').click();
      await detail.locator(':scope > summary').click();
      await detail.getByText('Full saved assertion', { exact: true }).click();
      assert.deepEqual(JSON.parse(await detail.locator('pre').innerText()), expected);
    } finally { await browser.close(); }
  } finally {
    await agent.close();
  }
}
