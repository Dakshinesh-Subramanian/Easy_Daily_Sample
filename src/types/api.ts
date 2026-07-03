export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  status?: number;
};

export type ApiErrorKind =
  | 'http'
  | 'network'
  | 'unauthorized'
  | 'timeout'
  | 'parse'
  | 'unknown';

export type ApiRequestMetadata = {
  endpoint: string;
  method: string;
  startedAt: number;
};
