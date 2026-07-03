export const STORAGE_KEYS = {
  USER_TOKEN: '@user_token',
  USER_DATA: '@user_data',
  APP_VERSION: '@app_version',
  IS_LOGGED_IN: '@is_logged_in',
  IS_GUEST: '@is_guest',
  AUTH: 'PREF_AUTH',
  USER_SESSION: 'PREF_USER_SESSION',
  SESSION_ID: 'PREF_SESSION_ID',
  SELECTED_ADDRESS: 'PREF_SELECTED_ADDRESS',
  TERMS_CONDITIONS_URL: '@terms_conditions_url',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
