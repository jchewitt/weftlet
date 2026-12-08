import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { chromium } from 'playwright-core';
import type { GraphFact } from '@weftlet/core';
import { startExplorerServer, type ExplorerReadService } from '../../src/visualization/explorer-server.js';

/** Read the pre-backup fixture assertion through both public clients on the restored volume. */
export async function checkRestoredClients(service: ExplorerReadService, expected: GraphFact) {
  const api = await startExplorerServer(service, { port: 0 });
  const agent = new Client({ name: 'recovery-qualification', version: '1' });
  try {
    await agent.connect(new StdioClientTransport({
      command: process.execPath,
      args: [resolve('dist/mcp.js'), '--graph-url', api.url, '--snapshot', expected.snapshotId],
      stderr: 'pipe'
    }));
    const response = await agent.callTool({ name: 'graph.fact', arguments: { factId: expected.id } });
    assert.ok(!response.isError);
    const contents = response.content as { text: string }[];
    assert.deepEqual(JSON.parse(contents[1]!.text).fact, expected);

    const browser = await chromium.launch({ executablePath: process.env.WEFTLET_BROWSER_EXECUTABLE, chromiumSandbox: true });
    try {
      const page = await browser.newPage();
      await page.goto(api.url);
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
    try { await agent.close(); } finally { await api.close(); }
  }
}
