type FactUpdate = { ordinal: number; statement: string };

// TDB2 commits one SPARQL Update request as a transaction. Keep the original
// guarded operations intact so old checkpoints and concurrent writers still compose.
export async function* factUpdateGroups(updates: AsyncIterable<FactUpdate>) {
  const byteLimit = 2 * 1024 * 1024;
  let group: FactUpdate[] = [];
  let bytes = 0;
  for await (const update of updates) {
    const size = Buffer.byteLength(update.statement);
    if (group.length && bytes + 2 + size > byteLimit) {
      yield group;
      group = [];
      bytes = 0;
    }
    bytes += (group.length ? 2 : 0) + size; // Two bytes for the SPARQL separator.
    group.push(update);
    if (group.length === 4 || bytes >= byteLimit) {
      yield group;
      group = [];
      bytes = 0;
    }
  }
  if (group.length) yield group;
}
