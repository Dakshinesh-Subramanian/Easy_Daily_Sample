import { Colors } from '@/constants/Colors';
import type { AppTheme } from '@/models/homePageAPIModel/HomePageAPIModel';

export type ResolvedHomeTheme = {
  primary: string;
  primaryDark: string;
  pageBg: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  accent: string;
  badge: string;
  toolbarText: string;
  featuredTint: string;
};

function safeHex(c: string | undefined | null, fallback: string): string {
  if (!c || typeof c !== 'string') return fallback;
  const t = c.trim();
  if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(t)) return t;
  return fallback;
}

/**
 * Maps home API `appTheme` (same shape as app version / config themes) onto UI chrome.
 * Falls back to static `Colors` when fields are missing.
 */
export function resolveHomeTheme(
  appTheme: AppTheme | undefined | null,
  scheme: 'light' | 'dark' = 'light',
  /** From `appConfigService.getSelectedTheme()` after app-version API, if home payload omits theme. */
  fallbackTheme?: AppTheme | null,
): ResolvedHomeTheme {
  const base = Colors[scheme];
  const t = appTheme ?? fallbackTheme ?? null;
  const primary = safeHex(t?.appPrimaryColor, base.primary);
  const primaryDark = safeHex(t?.appColorPrimaryDark, primary);
  const pageBg = safeHex(t?.appBgm ?? t?.appColorBackground, (base as typeof Colors.light).contentMuted ?? '#F5F5F5');
  const surface = safeHex(t?.appWhiteColor, (base as typeof Colors.light).surfaceWhite ?? '#FFFFFF');
  const text = safeHex(t?.appBlackColor, base.text);
  const textSecondary = safeHex(t?.appColorHint, base.textSecondary);
  const border = safeHex(t?.appColorGray, base.border);
  const accent = safeHex(t?.appColorAccent, primary);
  const badge = safeHex(t?.appRedColor, base.error);
  const toolbarText = safeHex(t?.appWhiteAndColorText, '#FFFFFF');
  // Used for "Buy" buttons and delivery banners; keep it solid (Flutter-like).
  const featuredTint = safeHex(t?.appColorYellow, (base as typeof Colors.light).warning ?? '#F6C342');
  return {
    primary,
    primaryDark,
    pageBg,
    surface,
    text,
    textSecondary,
    border,
    accent,
    badge,
    toolbarText,
    featuredTint,
  };
}
