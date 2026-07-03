export const REGEX_PATTERNS = {
  MOBILE_NUMBER: /^[6-9]\d{9}$/,
  PIN_CODE: /^\d{6}$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

export const VALIDATION_MESSAGES = {
  REQUIRED: 'This field is required.',
  INVALID_MOBILE_NUMBER: 'Enter a valid mobile number.',
  INVALID_EMAIL: 'Enter a valid email address.',
  INVALID_PIN_CODE: 'Enter a valid PIN code.',
} as const;
