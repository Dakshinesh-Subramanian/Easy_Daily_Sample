export type AppErrorCode =
  | 'API_ERROR'
  | 'NETWORK_ERROR'
  | 'UNAUTHORIZED'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN_ERROR';

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly module: string;
  readonly cause?: unknown;
  readonly details?: unknown;

  constructor(params: {
    code: AppErrorCode;
    module: string;
    message: string;
    cause?: unknown;
    details?: unknown;
  }) {
    super(params.message);
    this.name = 'AppError';
    this.code = params.code;
    this.module = params.module;
    this.cause = params.cause;
    this.details = params.details;
  }
}

export function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Unexpected application error.';
}
