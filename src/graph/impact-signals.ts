import type { GraphFact, GraphNode } from '@weftlet/core';

// Undefined means ordinary evidence, null a call without local target proof, and an
// array the supporting occurrence IDs of a call with an indexed target definition.
export type CallSignalReader = (fact: GraphFact) => readonly string[] | null | undefined;
export const callRankingSignal: CallSignalReader = fact => {
  if (!fact.codeCall) return undefined;
  return fact.predicate === 'calls' && fact.codeCall.target !== 'external' && fact.codeCall.targetDefinitions.length
    ? fact.codeCall.targetOccurrences.map(proof => proof.factId) : null;
};

/** Query-order signals from saved evidence, never new assertions or authority. */
export function impactRankingSignals(facts: readonly GraphFact[], anchorTerms: readonly string[], readCall: CallSignalReader = callRankingSignal) {
  const definitions = new Map<string, Set<string>>();
  const callsiteReferences = new Set<string>();
  const calls = new Map<string, boolean>();
  for (const fact of facts) {
    if (fact.codeOccurrence?.role === 'definition' && fact.predicate === 'definedBy') {
      const paths = definitions.get(fact.subject.id) ?? new Set<string>();
      paths.add(fact.provenance.path); definitions.set(fact.subject.id, paths);
    }
    const call = readCall(fact);
    if (call !== undefined) calls.set(fact.id, call !== null);
    for (const id of call ?? []) callsiteReferences.add(id);
  }
  const explicit = (node: GraphNode) => anchorTerms.some(term =>
    `${node.id} ${node.label} ${node.codeSymbol?.nativeSymbol ?? ''}`.toLowerCase().includes(term));
  const unindexed = (node: GraphNode) => node.kind === 'CodeSymbol' &&
    node.codeSymbol?.resolution === 'no-indexed-definition';
  const hub = (node: GraphNode) => unindexed(node) && !explicit(node);
  const penalty = (fact: GraphFact) => [fact.subject, fact.object].some(hub) ? 8 : 0;
  const seedNodes = (fact: GraphFact) => {
    const eligible = [fact.subject, fact.object].filter(node => node.kind !== 'Project');
    const matching = eligible.filter(explicit);
    if (matching.length) return matching;
    // A cited local operation's library references must not turn those shared
    // library identities into zero-distance anchors for all their co-users.
    const local = eligible.filter(node => !unindexed(node));
    return local.length ? local : eligible;
  };
  const relationshipOrder = (fact: GraphFact) => {
    if (calls.get(fact.id) || callsiteReferences.has(fact.id)) return 0;
    if (fact.codeOccurrence?.role === 'reference') {
      if (explicit(fact.object)) return 0;
      const targetPaths = definitions.get(fact.object.id);
      // A saved reference across repository files is useful without a native
      // call proof. This only changes its query order, never its predicate.
      if (targetPaths && [...targetPaths].some(path => path !== fact.provenance.path)) return 0;
    }
    if (fact.codeOccurrence || calls.has(fact.id)) return 2;
    if (fact.predicate === 'contains' && (fact.subject.kind === 'Project' ||
      fact.object.kind === 'CodeSymbol' || fact.object.id.startsWith('symbol:scip:'))) return 2;
    return 0; // Keep intent, queue/data contracts, validation and legacy adapter relations available.
  };
  const contextOnly = (fact: GraphFact) => [fact.subject, fact.object].some(node =>
    hub(node) || (node.id.startsWith('contract:module:') && !explicit(node)));
  return { penalty, seedNodes, relationshipOrder, contextOnly };
}
