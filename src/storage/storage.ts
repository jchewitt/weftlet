import { coordinateMethods, withManagedCacheAccess, withManagedCachePath } from './coordination/managed-access.js';
import { withHeadLock } from './head-lock.js';
import { safeTransferPath } from './transfer-files.js';
// Modified for standalone extraction; see docs/extraction-manifest.json.
import { mkdir, writeFile, link, rm, stat, lstat } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

import type { GraphSnapshot, SemanticArtifact, SnapshotStore } from "@weftlet/core";
import { atomicRename } from './atomic-rename.js';
import { physicalArtifactKey, temporaryArtifactPath } from '../infrastructure/artifact-paths.js';
import { stringifyChunked } from '@discoveryjs/json-ext';
import { compactWritesEnabled, writeCompactSnapshot } from './compact-snapshot.js';
import { readJsonFile, readJsonProperty, writeJsonFile } from './streaming-json.js';
import { parseSnapshotHead, type SnapshotHead } from './head-state.js';

async function readJson<T>(path: string): Promise<T | undefined> {
  try {
    return await readJsonFile<T>(path);
  } catch (error) {
    if ((error as { code?: string }).code === 'ENOENT') return undefined;
    throw error;
  }
}

async function readWithLegacyPath<T>(path: string, legacyPath: string,
  read: (path: string) => Promise<T | undefined> = readJson<T>): Promise<T | undefined> {
  const current = await read(path);
  if (current !== undefined || path === legacyPath) return current;
  // No old file could have this component on supported filesystems. Do not attempt an
  // overlong fallback after a normal cache miss; other I/O/corruption errors still propagate.
  if (Buffer.byteLength(basename(legacyPath)) > 255) return undefined;
  if (process.platform === 'win32' && /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(basename(legacyPath))) return undefined;
  return read(legacyPath);
}

async function atomicJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temporary = temporaryArtifactPath(path);
  try {
    await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
    await atomicRename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

function safeKey(key: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,255}$/.test(key)) throw new Error('Unsafe storage identifier');
  return key;
}

export function snapshotPath(root: string, snapshotId: string, legacy = false): string {
  if (
    snapshotId.length > 256 ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(snapshotId) ||
    snapshotId === '.' ||
    snapshotId === '..'
  ) {
    throw new Error('snapshotId must be a safe storage identifier');
  }
  const directory = resolve(root, 'snapshots');
  const candidate = resolve(directory, `${legacy ? snapshotId : physicalArtifactKey(snapshotId)}.json`);
  const pathFromDirectory = relative(directory, candidate);
  if (
    pathFromDirectory === '..' ||
    pathFromDirectory.startsWith(`..${sep}`) ||
    isAbsolute(pathFromDirectory)
  ) {
    throw new Error('snapshotId must resolve within the snapshot directory');
  }
  return candidate;
}

export class FileSnapshotStore implements SnapshotStore {
  constructor(private readonly root: string) {
    return coordinateMethods(this, [root], ['write', 'readRevision', 'readHead', 'readHeadManifest', 'headId', 'readHeadState', 'updateHead']);
  }

  async write(snapshot: GraphSnapshot, options?: { requireAbsent: boolean }): Promise<void> {
    const destination = snapshotPath(this.root, snapshot.manifest.snapshotId);
    const prior = await this.readManifest(snapshot.manifest.snapshotId);
    if (prior) {
      if (options?.requireAbsent) throw Error('Snapshot already exists. Reconstruction requires an absent destination.');
      if (prior.contentDigest !== snapshot.manifest.contentDigest) {
        throw new Error(`Refusing to overwrite immutable snapshot ${snapshot.manifest.snapshotId} with different content`);
      }
      return; // Preserve an existing legacy file without copying or rewriting its bytes.
    }
    await mkdir(dirname(destination), { recursive: true });
    const temporary = temporaryArtifactPath(destination);
    try {
      if (compactWritesEnabled()) await writeCompactSnapshot(temporary, stringifyChunked(snapshot));
      else await writeJsonFile(temporary, snapshot);
      // Linking a complete file publishes atomically without ever replacing a winner.
      await link(temporary, destination);
    } catch (error) {
      if (options?.requireAbsent || (error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      const existing = await this.readManifest(snapshot.manifest.snapshotId);
      if (existing?.contentDigest !== snapshot.manifest.contentDigest) {
        throw new Error(
          `Refusing to overwrite immutable snapshot ${snapshot.manifest.snapshotId} with different content`,
        );
      }
    } finally {
      await rm(temporary, { force: true });
    }
  }

  read(snapshotId: string): Promise<GraphSnapshot | undefined> {
    // Preserve synchronous identifier rejection before any asynchronous admission/I/O.
    const path = snapshotPath(this.root, snapshotId), legacy = snapshotPath(this.root, snapshotId, true);
    return withManagedCacheAccess([this.root], () => readWithLegacyPath(path, legacy, async file => {
      try { return await readJsonFile<GraphSnapshot>(file, true); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error; }
    }));
  }

  /** Cache invalidation for read-only query sessions; not a cryptographic integrity claim. */
  async readRevision(snapshotId: string): Promise<string | undefined> {
    return readWithLegacyPath(snapshotPath(this.root, snapshotId), snapshotPath(this.root, snapshotId, true), async path => {
      try {
        const info = await stat(path, { bigint: true });
        return [path, info.dev, info.ino, info.size, info.mtimeNs, info.ctimeNs].join(':');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
      }
    });
  }

  private readManifest(snapshotId: string): Promise<GraphSnapshot['manifest'] | undefined> {
    return readWithLegacyPath(snapshotPath(this.root, snapshotId), snapshotPath(this.root, snapshotId, true), async path => {
      try {
        const manifest = await readJsonProperty<GraphSnapshot['manifest']>(path, 'manifest', true);
        if (!manifest || typeof manifest.contentDigest !== 'string') throw Error('Invalid snapshot manifest');
        return manifest;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
      }
    });
  }

  async readHead(headName: string): Promise<GraphSnapshot | undefined> {
    const snapshotId = await this.headId(headName);
    return snapshotId ? this.read(snapshotId) : undefined;
  }

  async readHeadManifest(headName: string): Promise<GraphSnapshot['manifest'] | undefined> {
    const snapshotId = await this.headId(headName);
    return snapshotId ? this.readManifest(snapshotId) : undefined;
  }

  async headId(headName: string): Promise<string | undefined> {
    return (await this.readHeadState(headName))?.snapshotId;
  }

  async readHeadState(headName: string): Promise<SnapshotHead | undefined> {
    const key = safeKey(headName);
    const head = await readWithLegacyPath<unknown>(
      join(this.root, 'heads', `${physicalArtifactKey(key)}.json`),
      join(this.root, 'heads', `${key}.json`),
    );
    return head === undefined ? undefined : parseSnapshotHead(head);
  }

  async updateHead(headName: string, snapshotId: string, condition?: { expectedSnapshotId: string | null }): Promise<void> {
    const destination = join(this.root, 'heads', `${physicalArtifactKey(safeKey(headName))}.json`);
    // Immutable snapshot verification can scan a large file. Keep it outside the
    // short head lock; retention/GC must coordinate separately with active readers.
    if (!(await this.readManifest(snapshotId))) throw new Error('Cannot point a head to an absent snapshot');
    await mkdir(dirname(destination), { recursive: true });
    await withHeadLock(`${destination}.lock`, async () => {
      if (condition) await safeTransferPath(destination, false, true);
      const current = await this.readHeadState(headName);
      if (condition && (current?.snapshotId ?? null) !== condition.expectedSnapshotId) throw Error('Snapshot head changed; inspect it and retry with an explicit current expectation');
      // An unchanged publication must preserve the rollback generation and head bytes.
      if (current?.snapshotId === snapshotId) return;
      // The current ID was already published. Check its ordinary file still exists,
      // without parsing a potentially multi-GiB graph inside the short CAS lock.
      if (current && !(await readWithLegacyPath(snapshotPath(this.root, current.snapshotId),
        snapshotPath(this.root, current.snapshotId, true), existingFile))) throw Error('Cannot advance a head with an absent current snapshot');
      await atomicJson(destination, { schemaVersion: 1, snapshotId,
        ...(current ? { previousSnapshotId: current.snapshotId } : {}) });
    });
  }

  /** Physical stored bytes (JSON or WEFTBR1). Use read() or snapshot export for decoded evidence. */
  file(snapshotId: string): Promise<string | undefined> {
    const path = snapshotPath(this.root, snapshotId), legacy = snapshotPath(this.root, snapshotId, true);
    return withManagedCachePath([this.root], () => readWithLegacyPath(path, legacy, existingFile));
  }
}

async function existingFile(path: string): Promise<string | undefined> {
  try {
    const info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink()) throw Error('Expected an ordinary storage file');
    return path;
  } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error; }
}
export const semanticArtifactPath = (root: string, key: string) => join(root, 'artifacts', 'semantic', `${physicalArtifactKey(safeKey(key))}.json`);

export class SemanticArtifactStore {
  constructor(private readonly root: string, private readonly legacyRoots: readonly string[] = []) {
    return coordinateMethods(this, [root, ...legacyRoots], ['read', 'readEntry', 'write', 'file'], ['file']);
  }

  async file(key: string): Promise<string | undefined> {
    for (const root of [this.root, ...this.legacyRoots]) {
      const path = await readWithLegacyPath(semanticArtifactPath(root, key), join(root, 'artifacts', 'semantic', `${safeKey(key)}.json`), existingFile);
      if (path) return path;
    }
    return undefined;
  }

  async read(key: string): Promise<SemanticArtifact | undefined> {
    return (await this.readEntry(key))?.artifact;
  }

  /** Only explicitly supplied roots are consulted; never enumerate other consumers' profiles. */
  async readEntry(key: string): Promise<{ artifact: SemanticArtifact; origin: 'primary' | 'legacy' } | undefined> {
    const filename = `${physicalArtifactKey(safeKey(key))}.json`;
    for (const [index, root] of [this.root, ...this.legacyRoots].entries()) {
      const artifact = await readWithLegacyPath<SemanticArtifact>(join(root, 'artifacts', 'semantic', filename),
        join(root, 'artifacts', 'semantic', `${key}.json`));
      if (artifact !== undefined) return { artifact, origin: index === 0 ? 'primary' : 'legacy' };
    }
    return undefined;
  }

  async write(artifact: SemanticArtifact): Promise<void> {
    const key = safeKey(artifact.key);
    const path = join(this.root, 'artifacts', 'semantic', `${physicalArtifactKey(key)}.json`);
    const prior = await readWithLegacyPath<SemanticArtifact>(path, join(this.root, 'artifacts', 'semantic', `${key}.json`));
    if (prior) {
      if (prior.outputDigest !== artifact.outputDigest) {
        throw new Error('Concurrent semantic artifact differs; retry with explicit force refresh');
      }
      return;
    }
    await mkdir(dirname(path), { recursive: true });
    const temporary = temporaryArtifactPath(path);
    try {
      await writeJsonFile(temporary, artifact);
      await link(temporary, path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      if ((await this.read(artifact.key))?.outputDigest !== artifact.outputDigest) {
        throw new Error('Concurrent semantic artifact differs; retry with explicit force refresh');
      }
    } finally {
      await rm(temporary, { force: true });
    }
  }
}
