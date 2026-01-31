export type ErrorCode =
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_RATE_LIMITED'
  | 'INVALID_RESPONSE'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export interface ProviderError {
  code: ErrorCode;
  message: string;
  provider: string;
  timestamp: number;
  retryable: boolean;
  originalError?: unknown;
}

export interface ErrorLog {
  id: string;
  error: ProviderError;
  context: Record<string, unknown>;
  stack?: string;
}

const errorLogs: ErrorLog[] = [];
const MAX_ERROR_LOGS = 1000;

function generateErrorId(): string {
  return `err_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export function createProviderError(
  code: ErrorCode,
  message: string,
  provider: string,
  originalError?: unknown
): ProviderError {
  const retryable = code === 'PROVIDER_TIMEOUT' ||
                    code === 'PROVIDER_RATE_LIMITED' ||
                    code === 'NETWORK_ERROR';

  return {
    code,
    message,
    provider,
    timestamp: Date.now(),
    retryable,
    originalError,
  };
}

export function logError(
  error: ProviderError,
  context: Record<string, unknown> = {}
): string {
  const errorLog: ErrorLog = {
    id: generateErrorId(),
    error,
    context,
    stack: error.originalError instanceof Error ? error.originalError.stack : undefined,
  };

  errorLogs.push(errorLog);

  if (errorLogs.length > MAX_ERROR_LOGS) {
    errorLogs.shift();
  }

  if (process.env.NODE_ENV === 'development') {
    console.error(`[Provider Error] ${error.provider}:`, {
      code: error.code,
      message: error.message,
      retryable: error.retryable,
      context,
    });
  } else {
    console.error(`[Provider Error] ${error.code}: ${error.message}`);
  }

  return errorLog.id;
}

export function classifyError(error: unknown, provider: string): ProviderError {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    if (message.includes('timeout') || message.includes('timed out')) {
      return createProviderError('PROVIDER_TIMEOUT', 'Request timed out', provider, error);
    }

    if (message.includes('rate limit') || message.includes('429') || message.includes('too many')) {
      return createProviderError('PROVIDER_RATE_LIMITED', 'Rate limit exceeded', provider, error);
    }

    if (message.includes('network') || message.includes('fetch') || message.includes('econnrefused')) {
      return createProviderError('NETWORK_ERROR', 'Network connection failed', provider, error);
    }

    if (message.includes('invalid') || message.includes('parse') || message.includes('json')) {
      return createProviderError('INVALID_RESPONSE', 'Invalid response format', provider, error);
    }

    if (message.includes('unavailable') || message.includes('503') || message.includes('502')) {
      return createProviderError('PROVIDER_UNAVAILABLE', 'Service unavailable', provider, error);
    }

    return createProviderError('UNKNOWN_ERROR', error.message, provider, error);
  }

  return createProviderError('UNKNOWN_ERROR', 'An unexpected error occurred', provider, error);
}

export function getRecentErrors(limit: number = 50): ErrorLog[] {
  return errorLogs.slice(-limit).reverse();
}

export function getErrorsByProvider(provider: string): ErrorLog[] {
  return errorLogs.filter((log) => log.error.provider === provider);
}

export function getErrorStats(): {
  total: number;
  byCode: Record<ErrorCode, number>;
  byProvider: Record<string, number>;
  recentRate: number;
} {
  const byCode: Record<string, number> = {};
  const byProvider: Record<string, number> = {};

  for (const log of errorLogs) {
    byCode[log.error.code] = (byCode[log.error.code] || 0) + 1;
    byProvider[log.error.provider] = (byProvider[log.error.provider] || 0) + 1;
  }

  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
  const recentErrors = errorLogs.filter((log) => log.error.timestamp > fiveMinutesAgo);
  const recentRate = recentErrors.length / 5;

  return {
    total: errorLogs.length,
    byCode: byCode as Record<ErrorCode, number>,
    byProvider,
    recentRate,
  };
}

export function clearErrorLogs(): void {
  errorLogs.length = 0;
}
