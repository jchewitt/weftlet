/** Real Git commits, SCIP, strict hydration and maintenance. No provider credentials. */
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, readdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { traversalApplication, traversalFixture } from '../../tests/fixtures/traversal.js';
import { ContextGraphHydrator } from '../../src/application/hydrator.js';
import { ScipTypeScriptIndexer } from '../../src/extraction/static.js';
import { enableCacheCoordination } from '../../src/storage/coordination/managed-root.js';
import { emptyRetentionPolicy } from '../../src/storage/retention/policy.js';
import { prepareRetention } from '../../src/storage/retention/prepared.js';
import { maintainRetention } from '../../src/storage/retention/maintenance.js';

const count = Number(process.argv[2]), commits = Number(process.argv[3] ?? 100);
assert.ok(Number.isSafeInteger(count) && count >= 0 && count <= 10000);
assert.ok(Number.isSafeInteger(commits) && commits >= 1 && commits <= 100);
const f = await traversalFixture(), root = await mkdtemp(join(tmpdir(), 'weftlet-growth-'));
async function measure() {
  const stats = { logical: 0, allocated: 0, snapshotBytes: 0, indexBytes: 0, snapshots: 0, blobs: 0 };
  for (const path of await readdir(root, {recursive:true})) {
    const info = await stat(join(root,path));
    if (!info.isFile()) continue;
    stats.logical += info.size;
    stats.allocated += info.blocks * 512;
    const parts = path.split(/[\\/]/);
    if (parts.includes('snapshots')) { stats.snapshotBytes += info.size; stats.snapshots++; }
    if (parts.includes('scip-blobs-v1')) { stats.indexBytes += info.size; stats.blobs++; }
  }
  return stats;
}
try {
  await enableCacheCoordination(root, {acknowledgeQuiescence:true});
  const config = {...f.config,storageScope:'workspace' as const,storagePath:join(root,'profile')};
  const app = traversalApplication(f,config,true);
  const hydrator = new ContextGraphHydrator({...app.dependencies,
    staticIndexer:new ScipTypeScriptIndexer(config.scip,app.storage,'shared-v1')});
  const policy = emptyRetentionPolicy();
  policy.profiles.push({path:'profile',repositoryId:config.repositoryId,owner:'example',reason:'measurement'});
  policy.activeScopes.push({profile:'profile',head:'default',owner:'example',reason:'active'});
  policy.history = {mode:'target',maxBytes:0};
  policy.retireCompanionIndexes = true;
  console.log(JSON.stringify({count,commits,initial:await measure()}));
  let lastIndex = '', maxBefore = 0;
  const start = performance.now();
  for (let n=0; n<=commits; n++) {
    const docOnly = n%2 === 1;
    if (docOnly) await writeFile(join(f.root,'docs/review.md'), 'Validation notes '+n+'\n');
    else await writeFile(join(f.root,'src/batch.ts'), 'export const revision'+n+' = 1;\n'+
      Array.from({length:count},(_,i)=>'export function stage'+i+'(v:number) { return v + '+i+'; }').join('\n'));
    const ref = await f.commit(), options = {ref,headName:'default'};
    const out = await hydrator.hydrate(options);
    const {manifest,facts} = out.snapshot;
    assert.equal(manifest.commitSha,ref);
    if (n) assert.equal(out.semanticExtracted,0);
    if (docOnly) assert.equal(manifest.scipIndexDigest,lastIndex);
    lastIndex = manifest.scipIndexDigest;
    if (n===commits) await hydrator.compareClean(options);
    const before = await measure();
    maxBefore = Math.max(maxBefore,before.allocated);
    const begin = performance.now();
    const plan = await prepareRetention({root,policy});
    assert.ok(plan.canApply,JSON.stringify(plan.issues));
    const result = await maintainRetention({root,policy,expectedRoot:plan.rootId,expectedPolicy:plan.policyDigest});
    assert.equal(result.status,'complete');
    const maintenanceMs = performance.now()-begin;
    const readStart = performance.now();
    const read = await app.store.readHead('default');
    const readMs = performance.now()-readStart;
    assert.equal(read?.manifest.contentDigest,manifest.contentDigest);
    const retained = await measure();
    assert.equal(retained.snapshots,Math.min(2,n+1));
    assert.equal(retained.blobs,n===0 || docOnly ? 1 : 2);
    console.log(JSON.stringify({n,docOnly,facts:facts.length,extracted:out.semanticExtracted,reused:out.semanticReused,
      retained,maintenanceMs,readMs,maxBefore,elapsedMs:performance.now()-start,cpu:process.cpuUsage(),maxRSS:process.resourceUsage().maxRSS}));
  }
} finally {
  for (const path of [root,f.root]) await rm(path,{recursive:true,force:true,maxRetries:5});
}
