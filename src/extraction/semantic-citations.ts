// Modified for sanitized validation diagnostics. See docs/extraction-manifest.json.
// Modified for standalone extraction; see docs/extraction-manifest.json.
import { invalidOutput } from './semantic-rejection.js';

/** Display line numbers without changing the source bytes used for provenance. */
export function numberedSemanticSource(content: string): string {
  return content
    .split('\n')
    .map((line, index) => `${index + 1}|${line.replace(/\r$/, '')}`)
    .join('\n');
}

export function semanticCitationSchema(lineCount: number): object {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['startLine', 'endLine'],
    properties: {
      startLine: { type: 'integer', minimum: 1, maximum: lineCount },
      endLine: { type: 'integer', minimum: 1, maximum: lineCount },
    },
  };
}

export function assertSemanticCitation(
  value: unknown,
  lineCount: number,
  location: { assertionIndex: number } | { diagnosticIndex: number },
): void {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => key !== 'startLine' && key !== 'endLine'))
    throw invalidOutput('invalid-citation', 'Invalid semantic citation', { ...location, field: 'citation' });
  const { startLine, endLine } = value as { startLine?: unknown; endLine?: unknown };
  if (typeof startLine !== 'number' || !Number.isInteger(startLine) || startLine < 1 || startLine > lineCount)
    throw invalidOutput('invalid-citation', 'Invalid source citation', { ...location, field: 'citation.startLine' });
  if (typeof endLine !== 'number' || !Number.isInteger(endLine) || endLine < startLine || endLine > lineCount)
    throw invalidOutput('invalid-citation', 'Invalid source citation', { ...location, field: 'citation.endLine' });
}
