import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Router } from 'expo-router';

export type ServerConfig = {
  name: string;
  apiKey: string;
  apiToken: string;
};

export class UrlConfigManager {
  static readonly PREF_BASE_URL = 'pref_base_url';
  static readonly PREF_CLIENT_API_KEY = 'pref_client_api_key';
  static readonly PREF_CLIENT_API_TOKEN = 'pref_client_api_token';
  static readonly PREF_IS_URL_CONFIGURED = 'pref_is_url_configured';

  /**
   * Manual switch (like your Flutter comment/uncomment).
   * - true  => ALWAYS show the URL config screen on app start (so you can change anytime)
   * - false => show URL config only when not configured yet
   */
  static readonly ALWAYS_SHOW_URL_CONFIG_SCREEN = false;

  static readonly DEFAULT_BASE_URL = process.env.EXPO_PUBLIC_DEFAULT_BASE_URL || 'https://mathura.easydaily.app:8443';
  static readonly DEFAULT_API_KEY = process.env.EXPO_PUBLIC_DEFAULT_API_KEY || 'skE8/boCHnnYq3l1YgSZSJPIONPCv73MhZ9p2aEdzj4=';
  static readonly DEFAULT_API_TOKEN =
    process.env.EXPO_PUBLIC_DEFAULT_API_TOKEN || '3YmS3tvRT12mILKvL0x754Yude+RvzkXO6+lD4PNWrsaCOHhQ4zdXaE8dhp7bNKK6Rrwx6DS/CHgAqP3eYaA7w==';

  static readonly SERVER_CONFIGS: Record<string, ServerConfig> = {
    'https://mathura.easydaily.app:8443': {
      name: 'Mathura',
      apiKey: process.env.EXPO_PUBLIC_MATHURA_API_KEY || 'skE8/boCHnnYq3l1YgSZSJPIONPCv73MhZ9p2aEdzj4=',
      apiToken:
        process.env.EXPO_PUBLIC_MATHURA_API_TOKEN || '3YmS3tvRT12mILKvL0x754Yude+RvzkXO6+lD4PNWrsaCOHhQ4zdXaE8dhp7bNKK6Rrwx6DS/CHgAqP3eYaA7w==',
    },
    'https://indianoasis.easydaily.app:8443': {
      name: 'Indian Oasis',
      apiKey: process.env.EXPO_PUBLIC_INDIANOASIS_API_KEY || 'h68+g4qo8/+AoU5Sb/hOlAb4a2s1AkYLbM/IcpoKfaI=',
      apiToken:
        process.env.EXPO_PUBLIC_INDIANOASIS_API_TOKEN || 'oq+rZMa0FGQGV2OEZk4YE15Zq0zaU8yBybA/OfEsYGsE/wdK7sUmu4cxZv2MgGeTGee4t9W3YPWC61ws6akaXA==',
    },
    'http://192.168.10.29:8080': {
      name: 'Test Server for VHC',
      apiKey: process.env.EXPO_PUBLIC_VHC_TEST_API_KEY || '4IOZuTzEx0V39pnp3mtRPgFIooUUoTqnpDSmAXLR4JM=',
      apiToken:
        process.env.EXPO_PUBLIC_VHC_TEST_API_TOKEN || 'fEFXdGH5r8eVDxBm82LNv4PE7nzlDaR3bezyyx5zsSJXsODeIuSw4yNJa3kfZwKyD4K6dVeovwj637me8xp4jA==',
    },
    'http://192.168.10.85:8080': {
      name: 'Test Server',
      apiKey: process.env.EXPO_PUBLIC_TEST_SERVER_API_KEY || 'jHRjyNwrz2F/TIPXY6UJ9kwyxlFvWvQReE8y4eTCMc8=',
      apiToken:
        process.env.EXPO_PUBLIC_TEST_SERVER_API_TOKEN || 'EeSm5+zmoXQTCbaj2zg/+wL+ugDx2Ub8YNA5mZek5y6eDiSpRtXkwlJBHETzdnnvzx6ko9fiwHx9yq9078+mTw==',
    },
    'https://farmfam.easydaily.app:8443': {
      name: 'FarmFam',
      apiKey: process.env.EXPO_PUBLIC_FARMFAM_API_KEY || 'Ic32dSDVbrqVlM+fHHCtDvZOUQD6FwNoyg/yhfx8sPE=',
      apiToken:
        process.env.EXPO_PUBLIC_FARMFAM_API_TOKEN || 'WFF4bHZuX5TZnbcztcHIy1mG4bebc1bFA09FrShZspiSd5b9iesAdUnmrdO888lTLsFLIKHh/q7V1yFnta5wtQ==',
    },
    'https://village-meat.easydaily.app:8443': {
      name: 'Village Meat',
      apiKey: process.env.EXPO_PUBLIC_VILLAGEMEAT_API_KEY || 'jHRjyNwrz2F/TIPXY6UJ9kwyxlFvWvQReE8y4eTCMc8=',
      apiToken:
        process.env.EXPO_PUBLIC_VILLAGEMEAT_API_TOKEN || 'EeSm5+zmoXQTCbaj2zg/+wL+ugDx2Ub8YNA5mZek5y6eDiSpRtXkwlJBHETzdnnvzx6ko9fiwHx9yq9078+mTw==',
    },
    'http://192.168.10.83:8080': {
      name: 'Village Meat Test Server',
      apiKey: process.env.EXPO_PUBLIC_VILLAGEMEAT_TEST_API_KEY || 'jHRjyNwrz2F/TIPXY6UJ9kwyxlFvWvQReE8y4eTCMc8=',
      apiToken:
        process.env.EXPO_PUBLIC_VILLAGEMEAT_TEST_API_TOKEN || 'EeSm5+zmoXQTCbaj2zg/+wL+ugDx2Ub8YNA5mZek5y6eDiSpRtXkwlJBHETzdnnvzx6ko9fiwHx9yq9078+mTw==',
    },
    'https://freshyday.easydaily.app:8443': {
      name: 'FreshyDay',
      apiKey: process.env.EXPO_PUBLIC_FRESHYDAY_API_KEY || 'e23BTPHSfVjIuTGMZS8iWO6jGrsP7rUY/nKcGvxUOD8=',
      apiToken:
        process.env.EXPO_PUBLIC_FRESHYDAY_API_TOKEN || 'cCLjrW5UNUrxk/Vec6VHCym8vgstUjcDMjZDeRJWxRmXHPMSKw2aPTriYr1hc7Wdoh2HAEwBP5oD220eEXbzSw==',
    },
    'https://suryafresh.easydaily.app:8443': {
      name: 'Surya Fresh',
      apiKey: process.env.EXPO_PUBLIC_SURYA_FRESH_API_KEY || 'Go6vJ+IYaJZ0jPeM3JwsfFmTSACKi5BLp5qqOOX7U94=',
      apiToken:
        process.env.EXPO_PUBLIC_SURYA_FRESH_API_TOKEN || 'Ot+sV19A+S8MAq/cB8lmuy7kZDke8jz3/vYBuAweWSFQuFdx2c+y92FMsHGxD0YFGanv8VlDXDGpbxm6r48R0Q==',
    },
    'https://medex.easydaily.app:8443': {
      name: 'MedEx',
      apiKey: process.env.EXPO_PUBLIC_MEDEX_API_KEY || 'AhzqUPddi3eOjQfrB9DgK9gNpjrKhLwXIXBDv6mJtIg=',
      apiToken:
        process.env.EXPO_PUBLIC_MEDEX_API_TOKEN || 'T056Situr2GxqjTvTBJ693uni2zFoDUFMhy41w8Lu6AkEH3DX2xyOnbfo78TrA8Ptd1/UbazhgVblqEP80pxbg==',
    },
    'https://vhc.easydaily.app:8443': {
      name: 'The Herbal Chicken',
      apiKey: process.env.EXPO_PUBLIC_VHC_API_KEY || '4IOZuTzEx0V39pnp3mtRPgFIooUUoTqnpDSmAXLR4JM=',
      apiToken:
        process.env.EXPO_PUBLIC_VHC_API_TOKEN || 'fEFXdGH5r8eVDxBm82LNv4PE7nzlDaR3bezyyx5zsSJXsODeIuSw4yNJa3kfZwKyD4K6dVeovwj637me8xp4jA==',
    },
  };

  static async shouldSkipUrlConfig(): Promise<boolean> {
    // Manual override: force URL config screen every time.
    if (UrlConfigManager.ALWAYS_SHOW_URL_CONFIG_SCREEN) return false;

    const raw = await AsyncStorage.getItem(UrlConfigManager.PREF_IS_URL_CONFIGURED);
    return raw === 'true';
  }

  /**
   * Centralized helper for app startup.
   * Returns true if URL is configured; otherwise navigates to `/urlConfig` and returns false.
   */
  static async ensureUrlConfigured(router: Router): Promise<boolean> {
    const configured = await UrlConfigManager.shouldSkipUrlConfig();
    if (!configured) {
      router.replace('/urlConfig');
      return false;
    }
    return true;
  }

  static async markUrlConfigured(configured: boolean): Promise<void> {
    await AsyncStorage.setItem(UrlConfigManager.PREF_IS_URL_CONFIGURED, configured ? 'true' : 'false');
  }

  /**
   * Show URL config screen before login (force show).
   * Equivalent to setting PREF_IS_URL_CONFIGURED = false in Flutter.
   */
  static async enableUrlConfigScreen(): Promise<void> {
    await UrlConfigManager.markUrlConfigured(false);
  }

  /**
   * Skip URL config screen (auto-proceed).
   * Equivalent to setting PREF_IS_URL_CONFIGURED = true in Flutter.
   */
  static async disableUrlConfigScreen(): Promise<void> {
    await UrlConfigManager.markUrlConfigured(true);
  }

  static async getBaseUrl(): Promise<string> {
    const url = await AsyncStorage.getItem(UrlConfigManager.PREF_BASE_URL);
    return url || UrlConfigManager.DEFAULT_BASE_URL;
  }

  static async getApiKey(): Promise<string> {
    const baseUrl = await UrlConfigManager.getBaseUrl();
    const predefined = UrlConfigManager.SERVER_CONFIGS[baseUrl];
    if (predefined) return predefined.apiKey;

    const key = await AsyncStorage.getItem(UrlConfigManager.PREF_CLIENT_API_KEY);
    return key || UrlConfigManager.DEFAULT_API_KEY;
  }

  static async getApiToken(): Promise<string> {
    const baseUrl = await UrlConfigManager.getBaseUrl();
    const predefined = UrlConfigManager.SERVER_CONFIGS[baseUrl];
    if (predefined) return predefined.apiToken;

    const token = await AsyncStorage.getItem(UrlConfigManager.PREF_CLIENT_API_TOKEN);
    return token || UrlConfigManager.DEFAULT_API_TOKEN;
  }

  static getPredefinedServers(): string[] {
    return Object.keys(UrlConfigManager.SERVER_CONFIGS);
  }

  static getServerName(url: string): string {
    return UrlConfigManager.SERVER_CONFIGS[url]?.name ?? 'Custom Server';
  }

  static isValidUrl(url: string): boolean {
    try {
      const u = new URL(url);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  static async setBaseUrl(url: string): Promise<void> {
    let cleanUrl = url.trim();
    if (cleanUrl.endsWith('/')) cleanUrl = cleanUrl.slice(0, -1);

    await AsyncStorage.setItem(UrlConfigManager.PREF_BASE_URL, cleanUrl);

    const predefined = UrlConfigManager.SERVER_CONFIGS[cleanUrl];
    if (predefined) {
      await AsyncStorage.setItem(UrlConfigManager.PREF_CLIENT_API_KEY, predefined.apiKey);
      await AsyncStorage.setItem(UrlConfigManager.PREF_CLIENT_API_TOKEN, predefined.apiToken);
    } else {
      await AsyncStorage.setItem(UrlConfigManager.PREF_CLIENT_API_KEY, UrlConfigManager.DEFAULT_API_KEY);
      await AsyncStorage.setItem(UrlConfigManager.PREF_CLIENT_API_TOKEN, UrlConfigManager.DEFAULT_API_TOKEN);
    }
  }

  static async resetToDefault(): Promise<void> {
    await AsyncStorage.setItem(UrlConfigManager.PREF_BASE_URL, UrlConfigManager.DEFAULT_BASE_URL);
    await AsyncStorage.setItem(UrlConfigManager.PREF_CLIENT_API_KEY, UrlConfigManager.DEFAULT_API_KEY);
    await AsyncStorage.setItem(UrlConfigManager.PREF_CLIENT_API_TOKEN, UrlConfigManager.DEFAULT_API_TOKEN);
    await UrlConfigManager.markUrlConfigured(false);
  }
}

