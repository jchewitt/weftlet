import type { GraphNodeKind } from '@weftlet/core';

// Only declared semantic kinds may be reported in a rejection. CodeSymbol
// requires indexed proof. RepositoryFile is a generation instruction only.
export const kinds = Object.freeze([
  'Project', 'Document', 'Capability', 'Workflow', 'Component', 'Contract', 'Evidence',
  'Invariant', 'Snapshot', 'Provider', 'PersistenceModel', 'Scope',
] as const satisfies readonly GraphNodeKind[]);
export type SemanticKind = typeof kinds[number];
export function isSemanticKind(value: unknown): value is SemanticKind {
  return typeof value === 'string' && (kinds as readonly string[]).includes(value);
}
