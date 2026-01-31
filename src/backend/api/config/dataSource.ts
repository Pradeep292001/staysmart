export type DataSource = 'mock' | 'booking';

export interface DataSourceConfig {
  source: DataSource;
  fallbackToMock: boolean;
  logRequests: boolean;
}

const config: DataSourceConfig = {
  source: (process.env.DATA_SOURCE as DataSource) || 'mock',
  fallbackToMock: process.env.FALLBACK_TO_MOCK !== 'false',
  logRequests: process.env.NODE_ENV === 'development',
};

export function getDataSourceConfig(): DataSourceConfig {
  return config;
}

export function isBookingEnabled(): boolean {
  return config.source === 'booking';
}

export function shouldFallbackToMock(): boolean {
  return config.fallbackToMock;
}

export function setDataSource(source: DataSource): void {
  config.source = source;
  if (config.logRequests) {
    console.log(`[DataSource] Switched to: ${source}`);
  }
}

export function getDataSource(): DataSource {
  return config.source;
}
