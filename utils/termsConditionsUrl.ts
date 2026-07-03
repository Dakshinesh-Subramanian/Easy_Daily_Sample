import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@terms_conditions_url';

/** Flutter `Utils.TERMS_CONDITIONS` default before API override */
export const DEFAULT_TERMS_CONDITIONS_URL = 'https://www.easydaily.com/privacy-policy';

/** Call after homepage (or app version) loads — mirrors overriding Utils.TERMS_CONDITIONS from API */
export async function persistTermsUrlFromHomeResponse(homeResponse: Record<string, any> | null | undefined): Promise<void> {
  try {
    const raw = homeResponse?.termsAndConditions ?? homeResponse?.privacyPolicyUrl ?? '';
    const url = String(raw).trim();
    if (url.startsWith('http')) {
      await AsyncStorage.setItem(STORAGE_KEY, url);
    }
  } catch (e) {
    console.warn('persistTermsUrlFromHomeResponse:', e);
  }
}

export async function getTermsConditionsUrl(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const u = String(stored ?? '').trim();
    if (u.startsWith('http')) return u;
  } catch {
    /* ignore */
  }
  return DEFAULT_TERMS_CONDITIONS_URL;
}
