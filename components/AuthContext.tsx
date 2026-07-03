import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { SESSION_KEYS } from '../constants/apiEndpoints';
import apiService from '../services/apiService';
import { logger } from '../src/services/logger';

interface AuthContextProps {
  isLoggedIn: boolean;
  isGuest: boolean;
  userData: any;
  login: (token: string, user: any) => Promise<void>;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
  storeAppVersion: (version: string) => Promise<void>;
  getAppVersionFromStorage: () => Promise<string | null>;
  logoutWithAPI: () => Promise<void>;
  authToken: string;
  /** Update stored user JSON + in-memory user (after profile GET / edits). */
  persistUser: (user: any) => Promise<void>;
  /** Replace Basic auth + user (after PIN change). */
  updateSessionCredentials: (token: string, user: any) => Promise<void>;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authToken, setAuthToken] = useState<string>('');

  useEffect(() => {
    checkAuthStatus();
  }, []);

  useEffect(() => {
    // Auto-logout when any API returns 401/403.
    apiService.setUnauthorizedHandler(() => {
      void logout();
    });
    return () => {
      apiService.setUnauthorizedHandler(null);
    };
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem(SESSION_KEYS.USER_TOKEN);
      const guestRaw = await AsyncStorage.getItem(SESSION_KEYS.IS_GUEST);
      const guest = guestRaw === 'true';
      setIsGuest(guest);

      if (token) {
        setAuthToken(token); // ✅ token is already a string
      } else {
        setAuthToken('');  // or handle missing token
      }
      const isLoggedInStorage = await AsyncStorage.getItem(SESSION_KEYS.IS_LOGGED_IN);
      //const authToken = await AsyncStorage.getItem(SESSION_KEYS.IS_LOGGED_IN);
      
      const loggedIn = guest || !!(token && isLoggedInStorage === 'true');
      logger.debug('AuthContext', 'Auth status resolved', {
        hasToken: Boolean(token),
        isLoggedInStorage,
        loggedIn,
        guest,
      });
      
      setIsLoggedIn(loggedIn);
      
      if (loggedIn && !guest) {
        const user = await AsyncStorage.getItem(SESSION_KEYS.USER_DATA);
        setUserData(user ? JSON.parse(user) : null);
      } else if (guest) {
        setUserData(null);
      }
    } catch (error) {
      logger.error('AuthContext', 'Error checking auth status', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (token: string, user: any) => {
    try {
      logger.info('AuthContext', 'Creating login session', { hasToken: Boolean(token) });
    
      await AsyncStorage.setItem(SESSION_KEYS.IS_GUEST, 'false');
      setIsGuest(false);
      await AsyncStorage.setItem(SESSION_KEYS.IS_LOGGED_IN, 'true');
      if (token) {
        await AsyncStorage.setItem(SESSION_KEYS.USER_TOKEN, token);
        setAuthToken(token);
      } else {
        setAuthToken('');
      }
      if (user) {
        await AsyncStorage.setItem(SESSION_KEYS.USER_DATA, JSON.stringify(user));
      }
      
      setIsLoggedIn(true);
      setUserData(user);
      logger.success('AuthContext', 'Login session created');
    } catch (error) {
      logger.error('AuthContext', 'Error during login', error);
    }
  };

  const persistUser = async (user: any) => {
    if (user == null) return;
    try {
      await AsyncStorage.setItem(SESSION_KEYS.USER_DATA, JSON.stringify(user));
      setUserData(user);
    } catch (e) {
      logger.error('AuthContext', 'Persist user failed', e);
    }
  };

  const updateSessionCredentials = async (token: string, user: any) => {
    try {
      await AsyncStorage.setItem(SESSION_KEYS.USER_TOKEN, token);
      setAuthToken(token);
      if (user != null) {
        await AsyncStorage.setItem(SESSION_KEYS.USER_DATA, JSON.stringify(user));
        setUserData(user);
      }
    } catch (e) {
      logger.error('AuthContext', 'Update session credentials failed', e);
    }
  };

  const loginAsGuest = async () => {
    try {
      await AsyncStorage.setItem(SESSION_KEYS.IS_GUEST, 'true');
      await AsyncStorage.setItem(SESSION_KEYS.IS_LOGGED_IN, 'false');
      await AsyncStorage.removeItem(SESSION_KEYS.USER_TOKEN);
      await AsyncStorage.removeItem(SESSION_KEYS.USER_DATA);
      setAuthToken('');
      setUserData(null);
      setIsGuest(true);
      setIsLoggedIn(true);
    } catch (error) {
      logger.error('AuthContext', 'Error during guest login', error);
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.multiRemove([
        SESSION_KEYS.USER_TOKEN,
        SESSION_KEYS.USER_DATA,
        SESSION_KEYS.IS_LOGGED_IN,
        SESSION_KEYS.IS_GUEST,
      ]);
      setIsLoggedIn(false);
      setIsGuest(false);
      setUserData(null);
      setAuthToken('');
    } catch (error) {
      logger.error('AuthContext', 'Error during logout', error);
    }
  };

  const storeAppVersion = async (version: string) => {
    try {
      logger.debug('AuthContext', 'Storing app version', { version });
      await AsyncStorage.setItem(SESSION_KEYS.APP_VERSION, version);
    } catch (error) {
      logger.error('AuthContext', 'Error storing app version', error);
    }
  };

  const getAppVersionFromStorage = async (): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(SESSION_KEYS.APP_VERSION);
    } catch (error) {
      logger.error('AuthContext', 'Error getting app version from storage', error);
      return null;
    }
  };

  const logoutWithAPI = async () => {
    try {
      // Call logout API
      const token = await AsyncStorage.getItem(SESSION_KEYS.USER_TOKEN);
      if (token) {
        const response = await apiService.logoutUser(token);
        if (!response.success) {
          logger.error('AuthContext', 'Logout API failed', response.error);
        }
      }
    } catch (error) {
      logger.error('AuthContext', 'Error during logoutWithAPI', error);
    } finally {
      await logout();
    }
  };

  return (
    <AuthContext.Provider value={{ 
      isLoggedIn, 
      isGuest,
      userData, 
      login, 
      loginAsGuest,
      logout, 
      loading,
      storeAppVersion,
      getAppVersionFromStorage,
      logoutWithAPI,
      authToken,
      persistUser,
      updateSessionCredentials,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
