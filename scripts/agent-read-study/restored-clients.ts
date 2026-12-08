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
import { chromium } from 'playwright-core';
import type { GraphFact } from '@weftlet/core';

async function withServer(cli: string, settings: string, args: string[], token: string,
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
export async function checkRestoredClients(endpoint: string, repository: string, scope: string, settings: string, contentDigest: string, expected: GraphFact) {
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
    for (const route of ['/', '/explorer.json', '/assets/app.js', '/api/v1/query'])
      assert.equal(await proxy(route), 401);
    assert.equal(await proxy('/explorer.json', true), 200);
    const query = (snapshotId: string) => JSON.stringify({ method: 'graph.fact', params: { snapshotId, factId: expected.id } });
    assert.equal(await proxy('/api/v1/query', true, query('other-scope')), 400);
    assert.equal(await proxy('/api/v1/query', true, query(expected.snapshotId)), 200);
  });
  await withServer(cli, settings, [], token, async ready => {
    assert.equal(ready.snapshotId, expected.snapshotId);
    assert.equal(ready.contentDigest, contentDigest);
    await readClients(ready.listenUrl, cli, contentDigest, expected);
  });
}

async function readClients(url: string, cli: string, contentDigest: string, expected: GraphFact) {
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

    const browser = await chromium.launch({ executablePath: process.env.WEFTLET_BROWSER_EXECUTABLE, chromiumSandbox: true });
    try {
      const page = await browser.newPage();
      await page.goto(url);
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
