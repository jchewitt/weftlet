// Query only generations still retained and published in at least one scope.
// DISTINCT prevents a generation published in two scopes from being charged twice.
export const publishedHistory = `{ SELECT DISTINCT ?g WHERE {
  GRAPH <urn:weftlet:publication:v1> { ?scope <urn:weftlet:publication:member> ?g }
  FILTER NOT EXISTS { GRAPH <urn:weftlet:retention:v1> { ?g <urn:weftlet:retention:retired> ?old } }
} }`;

export function historyGuard(graphs: readonly string[]) {
  if (!graphs.length || graphs.some(g => !/^urn:weftlet:study:generation:[a-f0-9]{64}$/.test(g))) {
    throw Error('Invalid published history inventory');
  }
  const terms = graphs.map(g => '<' + g + '>');
  // Membership survives eviction as an audit record. Test the same live set as
  // the budget read, inside the write transaction, including concurrent evictions.
  return `FILTER NOT EXISTS { ${publishedHistory} FILTER(?g NOT IN (${terms.join(',')})) }
    FILTER NOT EXISTS { VALUES ?expected { ${terms.join(' ')} }
      FILTER NOT EXISTS { ${publishedHistory} FILTER(?g = ?expected) } }`;
}
