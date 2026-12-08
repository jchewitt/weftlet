import { lstat, readdir, statfs } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';

async function currentDataDirectory(directory: string) {
  const names = (await readdir(directory)).filter(name => /^Data-[0-9]+$/.test(name));
  if (!names.length) throw Error('Expected an existing TDB2 data generation');
  return join(directory, names.reduce((latest, name) =>
    BigInt(name.slice(5)) > BigInt(latest.slice(5)) ? name : latest));
}

/** A colocated publisher must see the actual TDB2 volume in its mount namespace. */
export async function fusekiVolumeGuard(directory: string, minimumAvailableBytes: number) {
  if (!isAbsolute(directory) || !Number.isSafeInteger(minimumAvailableBytes) || minimumAvailableBytes <= 0)
    throw Error('Expected an absolute TDB2 directory and a positive free-space floor in bytes');
  const identity = await lstat(directory, { bigint: true });
  if (!identity.isDirectory() || !(await lstat(join(directory, 'tdb.lock'))).isFile())
    throw Error('Expected the mounted TDB2 database directory');
  return async () => {
    const active = await currentDataDirectory(directory);
    const data = await lstat(active, { bigint: true });
    if (!data.isDirectory() || data.dev !== identity.dev)
      throw Error('TDB2 publication requires its active data generation on the same volume as the database root');
    const disk = await statfs(active, { bigint: true });
    const current = await lstat(directory, { bigint: true });
    if (current.dev !== identity.dev || current.ino !== identity.ino)
      throw Error('TDB2 volume changed during publication');
    const available = disk.bavail * disk.bsize;
    if (available < BigInt(minimumAvailableBytes))
      throw Error(`TDB2 volume has ${available} available bytes, below the ${minimumAvailableBytes} byte floor. Free space and retry the same bundle.`);
  };
}
