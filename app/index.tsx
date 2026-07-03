import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../components/AuthContext';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/useColorScheme';
import { backgroundService } from '../services/BackgroundService';
import { apiService } from '../services/apiService';
import { appConfigService } from '../services/appConfigService';
import { versionService } from '../services/versionService';
import { logger } from '../src/services/logger';
import { UrlConfigManager } from '../utils/UrlConfigManager';

const IndexScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('Initializing...');
  const [error, setError] = useState<string | null>(null);
  const { isLoggedIn, storeAppVersion, loading: authLoading, userData } = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  useEffect(() => {
    logger.info('IndexScreen', 'Starting app initialization');
    const initializeApp = async () => {
      try {
        // Wait for AuthContext to finish loading
        if (authLoading) {
          setStatus('Loading authentication...');
          return;
        }

        setStatus('Checking server configuration...');
        const isUrlConfigured = await UrlConfigManager.ensureUrlConfigured(router);
        if (!isUrlConfigured) return;

        logger.debug('IndexScreen', 'Server configuration resolved');
        setStatus('Checking app version...');
        
        // Try to call app version API with better error handling
        try {
          const versionResponse = await apiService.getAppVersion();
          
          if (versionResponse.success && versionResponse.data) {
            const appData = versionResponse.data.response;
            
            // Store app version in local session storage
            await storeAppVersion(appData.version);
            
            // Store app configuration using the service
            await appConfigService.storeAppConfig(appData);
            
            // Check if app is under maintenance
            if (appData.appMaintenanceEnabled) {
              Alert.alert(
                'App Maintenance',
                appData.appMaintenanceMessage,
                [{ text: 'OK', onPress: () => setLoading(false) }]
              );
              return;
            }
            
            // Check for app updates using version service
            const shouldStopLoading = await versionService.checkForUpdate(
              appData.version, 
              appData.forceUpdate
            );
            
            if (shouldStopLoading) {
              setLoading(false);
              return;
            }
            
            logger.success('IndexScreen', 'App configuration stored successfully');
          } else {
            logger.warning('IndexScreen', 'Failed to get app version', versionResponse.error);
            // Don't block the app if API fails - continue with login check
          }
        } catch (apiError) {
          logger.warning('IndexScreen', 'App version API failed, continuing with offline mode', apiError);
          // Don't block the app if API fails - continue with login check
        }

        setStatus('Checking login status...');
        logger.debug('IndexScreen', 'Final auth check', {
          authLoading,
          isLoggedIn,
          hasUserData: Boolean(userData),
        });
        
        // Add a small delay to ensure navigation works properly
        setTimeout(() => {
          try {
            // Check if user is logged in
            if (isLoggedIn) {
              setStatus('Loading home...');
              logger.info('IndexScreen', 'User is logged in, navigating to home');
              router.replace('/home');
            } else {
              setStatus('Redirecting to login...');
              logger.info('IndexScreen', 'User is not logged in, navigating to startup');
            router.replace('/startup');
            }
          } catch (navError) {
            logger.error('IndexScreen', 'Navigation error', navError);
            setError('Navigation error occurred. Please restart the app.');
          } finally {
            setLoading(false);
          }
        }, 100);
        
      } catch (err) {
        logger.error('IndexScreen', 'Error initializing app', err);
        setError('Failed to initialize app. Please restart the app.');
        setLoading(false);
      }
    };

    // Add a small delay before starting initialization
    const timer = setTimeout(() => {
      initializeApp();
    }, 100);

    // Cleanup function
    return () => {
      clearTimeout(timer);
      try {
        backgroundService.stopService();
      } catch (error) {
        logger.warning('IndexScreen', 'Error stopping background service', error);
      }
    };
  }, [isLoggedIn, authLoading]); // Add authLoading as dependency

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.contentContainer}>
        <Image
          source={require('../assets/images/EasyDailyLogo.jpeg')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={[styles.title, { color: colors.primary }]}>EasyDaily</Text>
        <Text style={[styles.subtitle, { color: colors.text }]}>Software Solutions</Text>
        
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: 16 }} />
            <Text style={[styles.statusText, { color: colors.text }]}>{status}</Text>
          </View>
        )}
        
        {!loading && error && (
          <View style={styles.errorContainer}>
            <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
  },
  loadingContainer: {
    marginTop: 32,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    textAlign: 'center',
  },
  errorContainer: {
    marginTop: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  errorText: {
    textAlign: 'center',
    fontSize: 16,
  },
});

export default IndexScreen; 
