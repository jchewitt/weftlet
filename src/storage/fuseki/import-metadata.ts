import { field, statement } from './import-facts.js';

interface GenerationMetadata {
  envelope: string;
  summary: string;
  rankDigest: string;
  digest: string;
}

// Long individual quoted tokens are expensive for the ARQ Update parser. Bind
// their exact lexical value inside the guarded transaction, using shorter tokens.
export function metadataTerms(graph: string, metadata: GenerationMetadata) {
  const triples: string[] = [], bindings: string[] = [];
  for (const [key, value] of Object.entries(metadata)) {
    let term: string;
    if (value.length <= 4096) {
      term = JSON.stringify(value);
    } else {
      const pieces: string[] = [];
      for (let start = 0; start < value.length;) {
        let end = Math.min(start + 4096, value.length);
        const last = value.charCodeAt(end - 1);
        if (end < value.length && last >= 0xd800 && last <= 0xdbff) end--;
        pieces.push(JSON.stringify(value.slice(start, end)));
        start = end;
      }
      term = '?metadata' + bindings.length;
      bindings.push(`BIND(CONCAT(${pieces.join(',')}) AS ${term}) FILTER(BOUND(${term}))`);
    }
    triples.push(statement([graph, field(key), term]));
  }
  return { triples: `GRAPH ${graph} { ${triples.join('\n')} }`, bindings: bindings.join('\n') };
}
