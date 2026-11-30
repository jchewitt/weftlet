const blockPrefix = 'urn:weftlet:rank:';

/** Resolve complete batches in the pinned named graph. SPARQL rows can arrive in any order. */
export async function readFusekiImpactBlocks(
  graphIri: string,
  digests: readonly string[],
  select: (query: string) => Promise<readonly Record<string, string>[]>
): Promise<ReadonlyMap<string, string>> {
  const wanted = new Set(digests);
  if (
    !/^[a-z][a-z0-9+.-]*:[^\s<>"{}|^\x60\\]+$/i.test(graphIri) ||
    !digests.length ||
    wanted.size !== digests.length ||
    digests.some((digest) => !/^[0-9a-f]{64}$/.test(digest))
  ) {
    throw Error('Invalid impact block identity');
  }
  const values = digests.map((digest) => `<${blockPrefix}${digest}>`).join(' ');
  const rows = await select(`SELECT ?block ?bytes WHERE { VALUES ?block { ${values} }
    GRAPH <${graphIri}> { ?block <urn:weftlet:rank:block> ?bytes }
  } LIMIT ${digests.length + 1}`);
  const blocks = new Map<string, string>();
  for (const { block, bytes } of rows) {
    const digest = block?.slice(blockPrefix.length);
    if (!block?.startsWith(blockPrefix) || !digest || !wanted.delete(digest) || !bytes) {
      throw Error('Unexpected or ambiguous impact ranking block');
    }
    blocks.set(digest, bytes);
  }
  if (wanted.size) throw Error('Missing impact ranking block');
  return blocks;
}
