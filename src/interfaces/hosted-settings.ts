import { readFile } from 'node:fs/promises';
import { parseUniqueJson } from '../infrastructure/unique-json.js';

export async function readHostedSettings(path: string) {
  const config = parseUniqueJson(await readFile(path, 'utf8')) as Record<string, unknown>;
  if (!config || typeof config !== 'object' || Array.isArray(config) ||
      Object.keys(config).some(key => !['endpoint', 'repository', 'scope', 'volume', 'minimumAvailableBytes'].includes(key)) ||
      typeof config.endpoint !== 'string' || typeof config.repository !== 'string' || !config.repository.trim() ||
      typeof config.scope !== 'string' || !config.scope.trim())
    throw Error('Expected private Fuseki endpoint, repository and scope in hosted settings');
  return { endpoint: config.endpoint, repository: config.repository, scope: config.scope,
    volume: config.volume as string, minimumAvailableBytes: config.minimumAvailableBytes as number };
}
