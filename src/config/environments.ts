export type AppEnvironment = 'development' | 'production';

export type FeatureFlags = {
  enableApiLogging: boolean;
  enableLocalLogBuffer: boolean;
};

export type EnvironmentConfig = {
  name: AppEnvironment;
  apiTimeoutMs: number;
  loggingEnabled: boolean;
  productionSafeLogging: boolean;
  featureFlags: FeatureFlags;
};

const development: EnvironmentConfig = {
  name: 'development',
  apiTimeoutMs: 30000,
  loggingEnabled: true,
  productionSafeLogging: false,
  featureFlags: {
    enableApiLogging: true,
    enableLocalLogBuffer: true,
  },
};

const production: EnvironmentConfig = {
  name: 'production',
  apiTimeoutMs: 30000,
  loggingEnabled: true,
  productionSafeLogging: true,
  featureFlags: {
    enableApiLogging: true,
    enableLocalLogBuffer: true,
  },
};

export const ENVIRONMENTS: Record<AppEnvironment, EnvironmentConfig> = {
  development,
  production,
};

/**
 * Runtime environment switch.
 *
 * This file does not contain API URLs and does not resolve any fallback
 * environment. API URL selection remains owned by UrlConfigManager.
 *
 * __DEV__ is provided by React Native:
 * - true while running a development build
 * - false in a production/release build
 */
export const ACTIVE_ENVIRONMENT: AppEnvironment = __DEV__ ? 'development' : 'production';

export const appConfig = ENVIRONMENTS[ACTIVE_ENVIRONMENT];
