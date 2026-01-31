export {
  type ErrorCode,
  type ProviderError,
  type ErrorLog,
  createProviderError,
  logError,
  classifyError,
  getRecentErrors,
  getErrorsByProvider,
  getErrorStats,
  clearErrorLogs,
} from './errors';

export {
  staleCache,
  type FallbackResult,
  type FallbackOptions,
  withFallback,
  withFallbackSync,
  type CircuitState,
  getCircuitState,
  recordFailure,
  recordSuccess,
  isCircuitOpen,
  resetCircuit,
} from './fallback';

export {
  type SafeResponse,
  createSafeResponse,
  createErrorResponse,
  safeExecute,
  safeExecuteSync,
  wrapRouteHandler,
} from './safeRoute';
