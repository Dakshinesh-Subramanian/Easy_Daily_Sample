import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

export const PREF_KEYS = {
  AUTH: 'Authorization', // "Basic <base64...>" (or absent for guest)
  USER_SESSION: 'login_user_session', // JSON string
  SESSION_ID: 'session_id', // convenience extracted value (string)
  SELECTED_ADDRESS: 'selected_delivery_address', // JSON string
} as const;

export type StoredUserSession = Record<string, any> | null;

export async function setPrefAuth(auth: string | null): Promise<void> {
  if (!auth) {
    await AsyncStorage.removeItem(PREF_KEYS.AUTH);
    return;
  }
  await AsyncStorage.setItem(PREF_KEYS.AUTH, auth);
}

export async function getPrefAuth(): Promise<string | null> {
  const v = await AsyncStorage.getItem(PREF_KEYS.AUTH);
  if (!v) return null;
  if (v === 'null' || v === 'undefined') return null;
  return v;
}

export async function setUserSession(session: any | null): Promise<void> {
  if (!session) {
    await AsyncStorage.multiRemove([PREF_KEYS.USER_SESSION, PREF_KEYS.SESSION_ID]);
    return;
  }
  await AsyncStorage.setItem(PREF_KEYS.USER_SESSION, JSON.stringify(session));

  const id =
    session?.sessionId ??
    session?.usersID ??
    session?.userId ??
    session?.user?.id ??
    session?.id ??
    null;
  if (id != null) {
    await AsyncStorage.setItem(PREF_KEYS.SESSION_ID, String(id));
  } else {
    await AsyncStorage.removeItem(PREF_KEYS.SESSION_ID);
  }
}

export async function getUserSession(): Promise<StoredUserSession> {
  const raw = await AsyncStorage.getItem(PREF_KEYS.USER_SESSION);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function getPrefSessionId(): Promise<string | null> {
  const v = await AsyncStorage.getItem(PREF_KEYS.SESSION_ID);
  return v || null;
}

export async function setSelectedAddress(address: any | null): Promise<void> {
  if (!address) {
    await AsyncStorage.removeItem(PREF_KEYS.SELECTED_ADDRESS);
    return;
  }
  await AsyncStorage.setItem(PREF_KEYS.SELECTED_ADDRESS, JSON.stringify(address));
}

export async function getSelectedAddress(): Promise<any | null> {
  const raw = await AsyncStorage.getItem(PREF_KEYS.SELECTED_ADDRESS);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * DeviceId/UDID equivalent.
 * - Uses Expo Constants `deviceId` when available.
 * - Falls back to installationId or a stable string.
 */
export function getDeviceId(): string {
  const anyConst = Constants as any;
  return (
    anyConst?.deviceId ||
    anyConst?.installationId ||
    anyConst?.sessionId ||
    'unknown-device'
  );
}

