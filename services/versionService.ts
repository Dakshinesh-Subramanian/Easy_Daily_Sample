import Constants from 'expo-constants';
import { Alert, Linking } from 'react-native';

class VersionService {
  private readonly PACKAGE_NAME = 'com.easy.daily';

  // Get current app version from build
  getCurrentAppVersion(): string {
    return Constants.expoConfig?.version || '1.0.0';
  }

  // Compare versions (returns true if current version is older)
  isVersionOlder(currentVersion: string, serverVersion: string): boolean {
    const current = currentVersion.split('.').map(Number);
    const server = serverVersion.split('.').map(Number);
    
    for (let i = 0; i < Math.max(current.length, server.length); i++) {
      const currentPart = current[i] || 0;
      const serverPart = server[i] || 0;
      
      if (currentPart < serverPart) return true;
      if (currentPart > serverPart) return false;
    }
    
    return false; // Versions are equal
  }

  // Open Play Store for app update
  openPlayStore(): void {
    const playStoreUrl = `https://play.google.com/store/apps/details?id=${this.PACKAGE_NAME}`;
    
    Linking.openURL(playStoreUrl).catch((err) => {
      console.error('Error opening Play Store:', err);
      Alert.alert('Error', 'Unable to open Play Store. Please update manually.');
    });
  }

  // Check if update is needed and handle accordingly
  async checkForUpdate(serverVersion: string, forceUpdate: boolean): Promise<boolean> {
    const currentVersion = this.getCurrentAppVersion();
    const needsUpdate = this.isVersionOlder(currentVersion, serverVersion);
    
    // console.log('Current app version:', currentVersion);
    // console.log('Server app version:', serverVersion);
    // console.log('Update needed:', needsUpdate);
    // console.log('Force update:', forceUpdate);
    
    if (needsUpdate) {
      if (forceUpdate) {
        // Force update - user must update via Play Store
        Alert.alert(
          'Update Required',
          'A new version of EasyDaily is required to continue. Please update the app from the Play Store.',
          [
            {
              text: 'Update Now',
              onPress: () => {
                this.openPlayStore();
              },
            },
          ],
          { cancelable: false }
        );
        return true; // Indicates app should stop loading
      } else {
        // Optional update - show option to update later
        return new Promise((resolve) => {
          Alert.alert(
            'Update Available',
            'A new version of EasyDaily is available. Would you like to update now?',
            [
              {
                text: 'Later',
                style: 'cancel',
                onPress: () => {
                  // console.log('User chose to update later');
                  resolve(false); // Continue with app
                },
              },
              {
                text: 'Update Now',
                onPress: () => {
                  this.openPlayStore();
                  resolve(false); // Continue with app (user can update in background)
                },
              },
            ]
          );
        });
      }
    }
    
    return false; // No update needed, continue with app
  }

  // Get version comparison result
  getVersionComparison(currentVersion: string, serverVersion: string): {
    needsUpdate: boolean;
    isNewer: boolean;
    isEqual: boolean;
  } {
    const current = currentVersion.split('.').map(Number);
    const server = serverVersion.split('.').map(Number);
    
    for (let i = 0; i < Math.max(current.length, server.length); i++) {
      const currentPart = current[i] || 0;
      const serverPart = server[i] || 0;
      
      if (currentPart < serverPart) {
        return { needsUpdate: true, isNewer: false, isEqual: false };
      }
      if (currentPart > serverPart) {
        return { needsUpdate: false, isNewer: true, isEqual: false };
      }
    }
    
    return { needsUpdate: false, isNewer: false, isEqual: true };
  }
}

// Export singleton instance
export const versionService = new VersionService();
export default versionService; 
