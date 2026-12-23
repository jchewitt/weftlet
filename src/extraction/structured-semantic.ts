import { checkSemanticBytes } from './semantic-rejection.js';
import type { ExtractionContext, SemanticSource } from '@weftlet/core';
import type { ContextGraphConfig } from '../configuration/config.js';
import { decodeGeneratedOutput } from './semantic-validation.js';
import { semanticOutputSchema, type SemanticExtractor } from './semantic.js';
import { semanticProviderIdentity } from './semantic-identity.js';
import { semanticPrompt } from './semantic-prompt.js';
import { SemanticProviderError, type SemanticRunOptions } from './semantic-process.js';

type Request = (schema: unknown, prompt: string, options: SemanticRunOptions) => Promise<unknown>;
/** Shared validation/retry policy for structured CLI adapters; Codex retains its existing raw-artifact contract. */
export class StructuredCliSemanticExtractor implements SemanticExtractor {
  readonly identity: string;
  constructor(private readonly config: ContextGraphConfig['semantic'], private readonly request: Request) {
    this.identity = semanticProviderIdentity(config);
  }
  async extract(source: SemanticSource, context: ExtractionContext, options: SemanticRunOptions = {}) {
    if (options.signal?.aborted) throw new SemanticProviderError('cancelled', 'Semantic extraction cancelled');
    checkSemanticBytes('source', Buffer.byteLength(source.content), this.config.maxSourceBytes ?? 65_536);
    for (let attempt = 0; ; attempt++) {
      try {
        const parsed = await this.request(semanticOutputSchema(source.content.split('\n').length, { delegateFileKinds: true }), semanticPrompt(source, context, false), options);
        return { parsed: decodeGeneratedOutput(parsed, source), rawModelOutput: JSON.stringify(parsed) };
      } catch (error) {
        if (!(error instanceof SemanticProviderError) || !error.retryable || attempt >= (this.config.retries ?? 0) || options.signal?.aborted) throw error;
      }
    }
  }
}
