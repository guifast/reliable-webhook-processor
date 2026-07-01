export type ErrorKind = 'RETRYABLE' | 'NON_RETRYABLE';

export class ProcessingError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly kind: ErrorKind,
  ) {
    super(message);
  }
}

export const maxProcessingAttempts = 3;
const baseDelaysSeconds = [0, 5, 15, 45, 120];

export function retryDelaySeconds(attemptNumber: number): number {
  const base = baseDelaysSeconds[Math.min(attemptNumber, baseDelaysSeconds.length - 1)] ?? 120;
  const jitter = Math.floor(Math.random() * 3);
  return base + jitter;
}

export function isRetryable(error: unknown): boolean {
  return error instanceof ProcessingError && error.kind === 'RETRYABLE';
}

export function safeProcessingError(error: unknown): {
  code: string;
  message: string;
  retryable: boolean;
} {
  if (error instanceof ProcessingError) {
    return {
      code: error.code,
      message: error.message,
      retryable: error.kind === 'RETRYABLE',
    };
  }

  return {
    code: 'UNEXPECTED_PROCESSING_ERROR',
    message: 'Unexpected processing failure.',
    retryable: true,
  };
}
