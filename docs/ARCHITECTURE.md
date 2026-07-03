# EasyDaily React Native Architecture

## Current Architecture Findings

Reusable pieces to preserve:

- Expo Router route files in `app/` are already the working navigation contract.
- `constants/apiEndpoints.ts` is a strong starting point for endpoint centralization.
- `UrlConfigManager` already supports server switching and client credentials.
- `apiService`, `cartApi`, and `subscriptionApi` are useful business-facing service facades consumed by screens.
- Theme helpers in `utils/homeTheme.ts` and model generation under `models/` should remain.

Problems to fix incrementally:

- Direct `console.*` calls exist in screens, contexts, and services.
- HTTP transport is duplicated with `fetch` in multiple services.
- API errors are normalized differently per service.
- Runtime configuration, storage keys, route names, validation, and feature flags are split across files.
- Some UI files contain business logic and response-shape normalization that should move into services/hooks.

What should not be changed in the first pass:

- Public route names and screen filenames.
- Existing service method names used by screens.
- Existing backend endpoint contracts.
- User/session storage values already persisted on devices.

## Target Structure

```text
src/
  api/
  assets/
  components/
  config/
  constants/
  contexts/
  hooks/
  models/
  navigation/
  screens/
  services/
    api/
    logger/
  store/
  styles/
  types/
  utils/
  validators/
```

Expo Router can keep `app/` as route entrypoints. Over time, route files should become thin wrappers that render feature screens from `src/screens`.

## Migration Strategy

1. Add foundation modules: logger, environment config, constants, typed API client, error classes.
2. Route all HTTP calls through `src/services/api/apiClient.ts`, which uses React Native `fetch`.
3. Keep existing service facades stable while replacing their internals.
4. Replace direct console usage module-by-module with `logger`.
5. Move large screen business logic into hooks and services.
6. Add unit tests around service mappers before changing response parsing.

## Logger Usage

```ts
import { logger } from '@/src/services/logger';

logger.info('LoginScreen', 'User clicked login');
logger.success('AuthContext', 'Login session stored');
logger.warning('IndexScreen', 'App version API failed', error);
logger.error('ProfileAPI', 'Profile fetch failed', error);
logger.debug('CartScreen', 'Resolved cart segment', segment);
logger.apiRequest('/login', payload);
logger.apiResponse('/login', response);
logger.apiError('/login', error);
```

## API Usage

```ts
import { apiClient } from '@/src/services/api';
import { API_ENDPOINTS } from '@/src/services/api/apiEndpoints';

export async function getProfile(authToken: string) {
  return apiClient.request({
    endpoint: API_ENDPOINTS.USER_PROFILE,
    method: 'GET',
    headers: { Authorization: authToken },
  });
}
```

## Enterprise Recommendations

- Keep API URL selection in `UrlConfigManager`; do not add fallback API URLs in environment config.
- Keep secrets out of source control; move API credentials to secure runtime config when backend supports it.
- Add Crashlytics/Sentry sinks through `logger.addSink`.
- Add typed DTOs per API domain instead of broad `any`.
- Keep `app/` route files thin and move feature logic to `src/screens` and `src/hooks`.
- Block PRs on lint, TypeScript, unit tests, and critical E2E smoke tests.
