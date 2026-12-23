import { repositoryFileNode, type GraphNode } from '@weftlet/core';
import { isSemanticKind } from './semantic-kinds.js';
import { sha256 } from '../infrastructure/util.js';
import { invalidOutput } from './semantic-rejection.js';
export { repositoryFileNode } from '@weftlet/core';

/** Internal cache contract: changing this policy must also change snapshot assembly identity. */
export const repositoryNodeIdentityVersion = 2;

/** Reserved file IDs have a physical kind independent of their relationship role.
 * Validation never repairs a provider assertion or reclassifies a business concept.
 */
export function isCanonicalRepositoryNode(node: GraphNode): boolean {
  if (!isSemanticKind(node.kind)) return false;
  const prefix = /^(component:file:|document:)/.exec(node.id)?.[0];
  if (!prefix) return true;
  const path = node.id.slice(prefix.length);
  if (!path) return false;
  const canonical = repositoryFileNode(path);
  // Document also names logical documents (e.g. document:classification).
  // Only recognized document paths participate in the existing file policy.
  if (prefix === 'document:' && canonical.kind !== 'Document') return true;
  return node.id === canonical.id && node.kind === canonical.kind;
}

type Side = 'subject' | 'object';

function rejectFile(index: number, side: Side, id: string, received?: unknown, expected?: unknown): never {
  const mismatch = isSemanticKind(received) && isSemanticKind(expected) && received !== expected;
  throw invalidOutput('invalid-repository-node',
    `Invalid canonical repository-file identity at assertion[${index}].${side} (node ${sha256(id).slice(0, 16)}). ` +
    'Use the repositoryFileNode ID/kind policy; a relationship role does not override physical-file kind. No assertion was rewritten.',
    mismatch ? { assertionIndex: index, field: `${side}.kind`, expectedKind: expected, receivedKind: received }
      : { assertionIndex: index, field: `${side}.id` });
}

/** Only built-in wire responses may delegate a physical kind. Never infer
 * file membership from a label, predicate or business concept identifier. */
export function resolveGeneratedNode(value: unknown, side: Side, index: number): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const node = value as Record<string, unknown>;
  const { id, kind } = node;
  const delegated = kind === 'RepositoryFile';
  if (typeof id !== 'string' || id.length > 1000 || !id.trim()) return value;
  const prefix = /^(component:file:|document:)/.exec(id)?.[0];
  if (!prefix) {
    if (delegated) rejectFile(index, side, id);
    return value;
  }
  const path = id.slice(prefix.length);
  const canonical = repositoryFileNode(path);
  if (prefix === 'document:' && canonical.kind !== 'Document' && !delegated) return value;
  if (canonical.id !== id || path !== path.trim() || /[\\\x00-\x1f]|^[a-z]:/i.test(path) ||
      path.split('/').some(part => !part || part === '.' || part === '..')) rejectFile(index, side, id);
  if (delegated) return { ...node, kind: canonical.kind };
  if (isSemanticKind(kind) && kind !== canonical.kind) rejectFile(index, side, id, kind, canonical.kind);
  return value;
}

/** Keep the existing module document migration. Never coerce a physical code-file kind. */
export function assertSemanticRepositoryNodes(assertion: { subject: GraphNode; object: GraphNode }, index: number): void {
  for (const side of ['subject', 'object'] as const) {
    const node = assertion[side];
    if (!isCanonicalRepositoryNode(canonicalizeRepositoryDocumentNode(node))) {
      const path = node.id.slice('component:file:'.length);
      rejectFile(index, side, node.id, node.kind, path ? repositoryFileNode(path).kind : undefined);
    }
  }
}

/** Normalize only reserved document/file identities, never inferred business concept IDs. */
export function canonicalizeRepositoryDocumentNode(node: GraphNode): GraphNode {
  const match = /^(?:component:file:|document:)(.+)$/.exec(node.id);
  if (!match) return node;
  const canonical = repositoryFileNode(match[1]!);
  if (canonical.kind !== 'Document') return node;
  return { ...node, id: canonical.id, kind: canonical.kind };
}
