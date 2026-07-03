import { appConfig } from '@/src/config/environments';
import { logger } from '@/src/services/logger';
import { UrlConfigManager } from '@/utils/UrlConfigManager';
import { ApiClientError } from './apiErrors';

type UnauthorizedHandler = (() => void) | null;

export type ApiClientRequestConfig = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  endpoint: string;
  headers?: Record<string, string>;
  body?: unknown;
  signal?: AbortSignal;
  skipUnauthorizedHandler?: boolean;
  timeoutMs?: number;
};

export type ApiClientResponse<T = unknown> = {
  ok: boolean;
  status: number;
  data?: T;
  rawBody: string;
  headers: Headers;
  responseTimeMs: number;
};

class ApiClient {
  private unauthorizedHandler: UnauthorizedHandler = null;

  setUnauthorizedHandler(handler: UnauthorizedHandler): void {
    this.unauthorizedHandler = handler;
  }

  async request<T = unknown>(config: ApiClientRequestConfig): Promise<ApiClientResponse<T>> {
    const baseUrl = await UrlConfigManager.getBaseUrl();
    const apiKey = await UrlConfigManager.getApiKey();
    const apiToken = await UrlConfigManager.getApiToken();
    const url = config.endpoint.startsWith('http') ? config.endpoint : `${baseUrl}${config.endpoint}`;
    const method = config.method ?? 'GET';
    const startedAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      config.timeoutMs ?? appConfig.apiTimeoutMs,
    );

    const isFormData = typeof FormData !== 'undefined' && config.body instanceof FormData;
    const body = this.serializeBody(config.body, isFormData);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Client-Api-Key': apiKey,
      'Client-Api-Token': apiToken,
      ...(body != null && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...config.headers,
    };

    logger.apiRequest(config.endpoint, config.body, headers);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body,
        signal: config.signal ?? controller.signal,
      });

      const rawBody = await response.text();
      const responseTimeMs = Date.now() - startedAt;
      const data = this.parseBody<T>(rawBody, response.headers.get('content-type'));

      if (
        !config.skipUnauthorizedHandler &&
        (response.status === 401 || response.status === 403)
      ) {
        this.unauthorizedHandler?.();
      }

      const result: ApiClientResponse<T> = {
        ok: response.ok,
        status: response.status,
        data,
        rawBody,
        headers: response.headers,
        responseTimeMs,
      };

      logger.apiResponse(config.endpoint, data, {
        status: response.status,
        responseTimeMs,
      });

      return result;
    } catch (error) {
      const responseTimeMs = Date.now() - startedAt;

      if ((error as Error)?.name !== 'AbortError') {
        logger.apiError(config.endpoint, error, { responseTimeMs });
      }

      throw new ApiClientError({
        message: error instanceof Error ? error.message : 'Network request failed.',
        endpoint: config.endpoint,
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  private serializeBody(body: unknown, isFormData: boolean): BodyInit | undefined {
    if (body == null) {
      return undefined;
    }

    if (isFormData) {
      return body as FormData;
    }

    if (typeof body === 'string') {
      return body;
    }

    return JSON.stringify(body);
  }

  private parseBody<T>(rawBody: string, contentType: string | null): T | undefined {
    if (!rawBody) {
      return undefined;
    }

    const isJson = contentType?.toLowerCase().includes('application/json') ?? false;
    if (!isJson) {
      return undefined;
    }

    try {
      return JSON.parse(rawBody) as T;
    } catch (error) {
      throw new ApiClientError({
        message: 'API returned invalid JSON.',
        cause: error,
        details: rawBody.slice(0, 200),
      });
    }
  }
}

export const apiClient = new ApiClient();
export default apiClient;
