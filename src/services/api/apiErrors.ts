import { AppError } from '@/src/utils/errors/AppError';

export class ApiClientError extends AppError {
  readonly status?: number;
  readonly endpoint?: string;

  constructor(params: {
    module?: string;
    message: string;
    status?: number;
    endpoint?: string;
    cause?: unknown;
    details?: unknown;
  }) {
    super({
      code: params.status === 401 || params.status === 403 ? 'UNAUTHORIZED' : 'API_ERROR',
      module: params.module ?? 'ApiClient',
      message: params.message,
      cause: params.cause,
      details: params.details,
    });
    this.name = 'ApiClientError';
    this.status = params.status;
    this.endpoint = params.endpoint;
  }
}
