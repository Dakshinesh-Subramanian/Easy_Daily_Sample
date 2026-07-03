import { appConfig } from '@/src/config/environments';

export type LogType =
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'debug'
  | 'api_request'
  | 'api_response'
  | 'api_error';

export type LogEntry = {
  timestamp: string;
  type: LogType;
  module: string;
  message: string;
  payload?: unknown;
};

type ExternalLogSink = (entry: LogEntry) => void;

class Logger {
  private enabled = appConfig.loggingEnabled;
  private externalSinks: ExternalLogSink[] = [];
  private buffer: LogEntry[] = [];
  private readonly maxBufferSize = 250;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  addSink(sink: ExternalLogSink): void {
    this.externalSinks.push(sink);
  }

  getBufferedLogs(): LogEntry[] {
    return [...this.buffer];
  }

  clearBufferedLogs(): void {
    this.buffer = [];
  }

  info(module: string, message: string, payload?: unknown): void {
    this.write('info', module, message, payload);
  }

  success(module: string, message: string, payload?: unknown): void {
    this.write('success', module, message, payload);
  }

  warning(module: string, message: string, payload?: unknown): void {
    this.write('warning', module, message, payload);
  }

  error(module: string, message: string, payload?: unknown): void {
    this.write('error', module, message, payload);
  }

  debug(module: string, message: string, payload?: unknown): void {
    this.write('debug', module, message, payload);
  }

  apiRequest(endpoint: string, payload?: unknown, headers?: unknown): void {
    this.write('api_request', 'ApiClient', `Request: ${endpoint}`, { payload, headers });
  }

  apiResponse(endpoint: string, response?: unknown, metadata?: unknown): void {
    this.write('api_response', 'ApiClient', `Response: ${endpoint}`, { response, metadata });
  }

  apiError(endpoint: string, error: unknown, metadata?: unknown): void {
    this.write('api_error', 'ApiClient', `Failure: ${endpoint}`, { error, metadata });
  }

  private write(type: LogType, module: string, message: string, payload?: unknown): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      type,
      module,
      message,
      payload: this.sanitizePayload(payload),
    };

    if (appConfig.featureFlags.enableLocalLogBuffer) {
      this.buffer = [...this.buffer.slice(-(this.maxBufferSize - 1)), entry];
    }

    this.externalSinks.forEach((sink) => sink(entry));

    if (!this.enabled) {
      return;
    }

    const printable = `[${entry.timestamp}] [${entry.type.toUpperCase()}] [${entry.module}] ${entry.message}`;

    switch (type) {
      case 'error':
      case 'api_error':
        console.log(printable, entry.payload);
        break;
      case 'warning':
        console.warn(printable, entry.payload);
        break;
      case 'debug':
        console.debug(printable, entry.payload);
        break;
      case 'info':
      case 'success':
      case 'api_request':
      case 'api_response':
      default:
        console.info(printable, entry.payload);
    }
  }

  private sanitizePayload(payload: unknown): unknown {
    if (!appConfig.productionSafeLogging || payload == null) {
      return payload;
    }

    if (payload instanceof Error) {
      return {
        name: payload.name,
        message: payload.message,
      };
    }

    if (typeof payload !== 'object') {
      return payload;
    }

    return JSON.parse(
      JSON.stringify(payload, (key, value) => {
        const lowerKey = key.toLowerCase();
        if (
          lowerKey.includes('token') ||
          lowerKey.includes('authorization') ||
          lowerKey.includes('password') ||
          lowerKey.includes('apikey') ||
          lowerKey.includes('api-key')
        ) {
          return '[REDACTED]';
        }
        return value;
      }),
    );
  }
}

export const logger = new Logger();
export default logger;
