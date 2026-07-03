import AsyncStorage from '@react-native-async-storage/async-storage';
export type AppVersionApiResponse = any;

export interface AppConfig {
  vendorInfo: any;
  themes: any[];
  languages: any[];
  banners: any;
  startupSliders: any[];
  paymentGateways: any[];
  geoCheckEnabled: boolean;
  geoCurrentLocEnabled: boolean;
  locationReferalEnabled: boolean;
  locationOtpLoginEnabled: boolean;
  appLoginSkipFlag: boolean;
}

class AppConfigService {
  private readonly CONFIG_KEY = '@app_config';

  // Store app configuration
  async storeAppConfig(appData: AppVersionApiResponse['response']): Promise<void> {
    try {
      const config: AppConfig = {
        vendorInfo: appData.vendorInfo,
        themes: appData.appThemesList,
        languages: appData.languageList,
        banners: appData.banner,
        startupSliders: appData.startupSliderList,
        paymentGateways: appData.paymentGatewayList,
        geoCheckEnabled: appData.geoCheckEnabled,
        geoCurrentLocEnabled: appData.geoCurrentLocEnabled,
        locationReferalEnabled: appData.locationReferalEnabled,
        locationOtpLoginEnabled: appData.locationOtpLoginEnabled,
        appLoginSkipFlag: appData.appLoginSkipFlag,
      };

      await AsyncStorage.setItem(this.CONFIG_KEY, JSON.stringify(config));
      // console.log('App configuration stored successfully');
    } catch (error) {
      console.error('Error storing app configuration:', error);
    }
  }

  // Get app configuration
  async getAppConfig(): Promise<AppConfig | null> {
    try {
      const config = await AsyncStorage.getItem(this.CONFIG_KEY);
      return config ? JSON.parse(config) : null;
    } catch (error) {
      console.error('Error getting app configuration:', error);
      return null;
    }
  }

  // Get vendor info
  async getVendorInfo(): Promise<any | null> {
    try {
      const config = await this.getAppConfig();
      return config?.vendorInfo || null;
    } catch (error) {
      console.error('Error getting vendor info:', error);
      return null;
    }
  }

  // Get app themes
  async getAppThemes(): Promise<any[]> {
    try {
      const config = await this.getAppConfig();
      return config?.themes || [];
    } catch (error) {
      console.error('Error getting app themes:', error);
      return [];
    }
  }

  // Get selected theme
  async getSelectedTheme(): Promise<any | null> {
    try {
      const themes = await this.getAppThemes();
      return themes.find(theme => theme.appThemeSelected) || null;
    } catch (error) {
      console.error('Error getting selected theme:', error);
      return null;
    }
  }

  // Get languages
  async getLanguages(): Promise<any[]> {
    try {
      const config = await this.getAppConfig();
      return config?.languages || [];
    } catch (error) {
      console.error('Error getting languages:', error);
      return [];
    }
  }

  // Get banners
  async getBanners(): Promise<any | null> {
    try {
      const config = await this.getAppConfig();
      return config?.banners || null;
    } catch (error) {
      console.error('Error getting banners:', error);
      return null;
    }
  }

  // Get startup sliders
  async getStartupSliders(): Promise<any[]> {
    try {
      const config = await this.getAppConfig();
      return config?.startupSliders || [];
    } catch (error) {
      console.error('Error getting startup sliders:', error);
      return [];
    }
  }

  // Get payment gateways
  async getPaymentGateways(): Promise<any[]> {
    try {
      const config = await this.getAppConfig();
      return config?.paymentGateways || [];
    } catch (error) {
      console.error('Error getting payment gateways:', error);
      return [];
    }
  }

  // Check if geo check is enabled
  async isGeoCheckEnabled(): Promise<boolean> {
    try {
      const config = await this.getAppConfig();
      return config?.geoCheckEnabled || false;
    } catch (error) {
      console.error('Error checking geo check status:', error);
      return false;
    }
  }

  // Check if current location is enabled
  async isCurrentLocationEnabled(): Promise<boolean> {
    try {
      const config = await this.getAppConfig();
      return config?.geoCurrentLocEnabled || false;
    } catch (error) {
      console.error('Error checking current location status:', error);
      return false;
    }
  }

  // Check if referral is enabled
  async isReferralEnabled(): Promise<boolean> {
    try {
      const config = await this.getAppConfig();
      return config?.locationReferalEnabled || false;
    } catch (error) {
      console.error('Error checking referral status:', error);
      return false;
    }
  }

  // Check if OTP login is enabled
  async isOtpLoginEnabled(): Promise<boolean> {
    try {
      const config = await this.getAppConfig();
      return config?.locationOtpLoginEnabled || false;
    } catch (error) {
      console.error('Error checking OTP login status:', error);
      return false;
    }
  }

  // Check if login skip is enabled
  async isLoginSkipEnabled(): Promise<boolean> {
    try {
      const config = await this.getAppConfig();
      return config?.appLoginSkipFlag || false;
    } catch (error) {
      console.error('Error checking login skip status:', error);
      return false;
    }
  }

  // Clear app configuration
  async clearAppConfig(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.CONFIG_KEY);
      console.log('App configuration cleared successfully');
    } catch (error) {
      console.error('Error clearing app configuration:', error);
    }
  }
}

// Export singleton instance
export const appConfigService = new AppConfigService();
export default appConfigService; 
