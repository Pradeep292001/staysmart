import { classifyError, logError, ProviderError } from './errors';

export interface SafeResponse<T> {
  success: boolean;
  data: T | null;
  degraded: boolean;
  message?: string;
}

export function createSafeResponse<T>(data: T, degraded: boolean = false): SafeResponse<T> {
  return {
    success: true,
    data,
    degraded,
  };
}

export function createErrorResponse<T>(message: string): SafeResponse<T> {
  return {
    success: false,
    data: null,
    degraded: true,
    message,
  };
}

export async function safeExecute<T>(
  operation: () => T | Promise<T>,
  options: {
    fallback: T;
    provider: string;
    context?: Record<string, unknown>;
    userMessage?: string;
  }
): Promise<{ data: T; error?: ProviderError }> {
  const { fallback, provider, context = {}, userMessage } = options;

  try {
    const result = operation();
    const data = result instanceof Promise ? await result : result;
    return { data };
  } catch (error) {
    const providerError = classifyError(error, provider);
    logError(providerError, context);

    return {
      data: fallback,
      error: providerError,
    };
  }
}

export function safeExecuteSync<T>(
  operation: () => T,
  options: {
    fallback: T;
    provider: string;
    context?: Record<string, unknown>;
  }
): { data: T; error?: ProviderError } {
  const { fallback, provider, context = {} } = options;

  try {
    const data = operation();
    return { data };
  } catch (error) {
    const providerError = classifyError(error, provider);
    logError(providerError, context);

    return {
      data: fallback,
      error: providerError,
    };
  }
}

export function wrapRouteHandler<TParams, TResult>(
  handler: (params: TParams) => TResult | Promise<TResult>,
  options: {
    fallback: TResult;
    provider: string;
    logContext?: (params: TParams) => Record<string, unknown>;
  }
): (params: TParams) => Promise<TResult> {
  return async (params: TParams): Promise<TResult> => {
    try {
      const result = handler(params);
      return result instanceof Promise ? await result : result;
    } catch (error) {
      const context = options.logContext ? options.logContext(params) : {};
      const providerError = classifyError(error, options.provider);
      logError(providerError, context);

      return options.fallback;
    }
  };
}
