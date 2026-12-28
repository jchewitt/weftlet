export type ReadFailureCategory = 'lease' | 'transport' | 'comparison' | 'unavailable';

export class HostedReadFailure extends Error {
  constructor(readonly category: ReadFailureCategory, message: string, cause?: unknown) {
    super(message, { cause });
  }
}

export function readFailureCategory(value: unknown): ReadFailureCategory | undefined {
  if (value === 'lease' || value === 'transport' || value === 'comparison' || value === 'unavailable') return value;
}
