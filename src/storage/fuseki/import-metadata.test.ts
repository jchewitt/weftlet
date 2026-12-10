import { expect, it } from 'vitest';
import { metadataTerms } from './import-metadata.js';

it('keeps plain and bound RDF values exact across chunk boundaries', () => {
  const envelope = 'a'.repeat(4095) + '🧵\n"quoted"\\path';
  const summary = '\t😀'.repeat(2000);
  const { triples, bindings } = metadataTerms('<urn:fixture>', { envelope, summary, rankDigest: 'one', digest: 'two' });
  expect(triples).toContain('<urn:weftlet:study:envelope> ?metadata0');
  expect(triples).toContain('<urn:weftlet:study:summary> ?metadata1');
  expect(triples).toContain('<urn:weftlet:study:digest> "two"');
  const values = [...bindings.matchAll(/BIND\(CONCAT\((.*)\) AS \?metadata\d+\)/g)].map(match => {
    const chunks: string[] = JSON.parse('[' + match[1] + ']');
    expect(chunks.every(chunk => chunk.length <= 4096 && chunk.isWellFormed())).toBe(true);
    return chunks.join('');
  });
  expect(values).toEqual([envelope, summary]);
});
