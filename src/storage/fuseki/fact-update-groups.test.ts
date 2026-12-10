import { expect, it } from 'vitest';
import { factUpdateGroups } from './fact-update-groups.js';

async function sizes(...statements: string[]) {
  async function* parts() {
    for (const [ordinal, statement] of statements.entries()) yield { ordinal, statement };
  }
  const result = [];
  for await (const group of factUpdateGroups(parts())) result.push(group.map(part => part.ordinal));
  return result;
}

it('packs complete checkpoints within four operations and two MiB of UTF-8 including separators', async () => {
  const almostFull = 'é'.repeat(1024 * 1024 - 1);
  expect(await sizes()).toEqual([]);
  expect(await sizes('a', 'b', 'c', 'd', 'e')).toEqual([[0, 1, 2, 3], [4]]);
  expect(await sizes(almostFull, 'a')).toEqual([[0], [1]]);
  expect(await sizes(almostFull + 'xyz', 'b', 'c')).toEqual([[0], [1, 2]]);
});
