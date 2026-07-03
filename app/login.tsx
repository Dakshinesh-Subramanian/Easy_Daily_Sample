import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import { useAuth } from '../components/AuthContext';
// import AutoSlider from '../components/AutoSlider';
// import Toast from '../components/Toast';
import { btoa } from '../utils/base64';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/useColorScheme';
import { apiService } from '../services/apiService';
import { appConfigService } from '../services/appConfigService';
import { resolveHomeTheme, type ResolvedHomeTheme } from '../utils/homeTheme';

/**
 * Login API (matches `apiService` + `API_ENDPOINTS`):
 *
 * 1) Check mobile (before PIN/OTP):
 *    POST {BASE_URL}/user/check_mobile_number
 *    Headers: Content-Type: application/json, Accept: application/json,
 *             Client-Api-Key: <from UrlConfig>, Client-Api-Token: <from UrlConfig>
 *    Body: { "mobileNumber": "9876543210" }
 *
 * 2) Login (PIN for registered user, or OTP for new user):
 *    POST {BASE_URL}/user/login
 *    Same headers as above.
 *    Body: { "mobileNumber": "9876543210", "password": "<4-digit PIN or 6-digit OTP>" }
 *
 * curl — check mobile:
 *   curl -sS -X POST "${BASE_URL}/user/check_mobile_number" \
 *     -H "Content-Type: application/json" -H "Accept: application/json" \
 *     -H "Client-Api-Key: YOUR_KEY" -H "Client-Api-Token: YOUR_TOKEN" \
 *     -d '{"mobileNumber":"9876543210"}'
 *
 * curl — login with PIN:
 *   curl -sS -X POST "${BASE_URL}/user/login" \
 *     -H "Content-Type: application/json" -H "Accept: application/json" \
 *     -H "Client-Api-Key: YOUR_KEY" -H "Client-Api-Token: YOUR_TOKEN" \
 *     -d '{"mobileNumber":"9876543210","password":"1234"}'
 */
interface SliderItem {
  startupSliderId: number;
  startupSliderName: string;
  startupSliderDescription: string;
  startupSliderImageUrl: string;
  startupSliderWebUrl: string;
  startupSliderOrderIndex: number;
  startupSliderEnabled: boolean;
}

const LoginScreen: React.FC = () => {
  const [mobileNumber, setMobileNumber] = useState('');
  const [pin, setPin] = useState('');
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPinInput, setShowPinInput] = useState(false);
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [sliders, setSliders] = useState<SliderItem[]>([]);
  const [loginBanners, setLoginBanners] = useState<string[]>([]);
  const [welcomeMessage, setWelcomeMessage] = useState<string>('');
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [skipEnabled, setSkipEnabled] = useState(false);
  const [homeTheme, setHomeTheme] = useState<ResolvedHomeTheme>(() => resolveHomeTheme(null, 'light'));
  const [toast, setToast] = useState({
    visible: false,
    message: '',
    type: 'info' as 'success' | 'error' | 'info',
  });

  const router = useRouter();
  const { login, loginAsGuest } = useAuth();
  const colorScheme = useColorScheme();
  const scheme = (colorScheme ?? 'light') as 'light' | 'dark';
  const colors = Colors[scheme];

  useEffect(() => {
    // Keep theme in sync if user changes OS scheme
    (async () => {
      const selectedTheme = await appConfigService.getSelectedTheme();
      setHomeTheme(resolveHomeTheme(null, scheme, selectedTheme));
    })();
  }, [scheme]);

  useEffect(() => {
    loadAppConfig();
  }, []);

  const loadAppConfig = async () => {
    try {
      const config = await appConfigService.getAppConfig();
      if (!config) return;

      setSliders(config.startupSliders || []);
      setSkipEnabled(config.appLoginSkipFlag || false);
      const selectedTheme = await appConfigService.getSelectedTheme();
      setHomeTheme(resolveHomeTheme(null, scheme, selectedTheme));

      const bannerArray = config?.banners?.bannerArray;
      if (Array.isArray(bannerArray) && bannerArray.length > 0) {
        const images = bannerArray
          .map((b: any) => String(b?.bannerImageUrl ?? '').trim())
          .filter((u: string) => u.length > 0);
        setLoginBanners(images);
        setWelcomeMessage(String(config?.banners?.welcomeMessage ?? '').trim());
        return;
      }

      const versionResponse = await apiService.getAppVersion();
      if (versionResponse.success && versionResponse.data?.response) {
        const appData = versionResponse.data.response;
        await appConfigService.storeAppConfig(appData);
        const nextSelectedTheme = await appConfigService.getSelectedTheme();
        setHomeTheme(resolveHomeTheme(null, scheme, nextSelectedTheme));
        const nextBannerArray = appData?.banner?.bannerArray;
        if (Array.isArray(nextBannerArray)) {
          const images = nextBannerArray
            .map((b: any) => String(b?.bannerImageUrl ?? '').trim())
            .filter((u: string) => u.length > 0);
          setLoginBanners(images);
          setWelcomeMessage(String(appData?.banner?.welcomeMessage ?? '').trim());
        }
      }
    } catch (error) {
      console.error('Error loading app config:', error);
    }
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ visible: true, message, type });
  };

  const hideToast = () => {
    setToast({ visible: false, message: '', type: 'info' });
  };

  const validateMobileNumber = (number: string): boolean => {
    return /^\d{10}$/.test(number);
  };

  const handleMobileNumberSubmit = async () => {
    // console.log("sdlkfsdklfjd mobile")
    if (!mobileNumber || mobileNumber.trim() === '') {
      showToast('Please enter mobile number', 'error');
      return;
    }

    if (!validateMobileNumber(mobileNumber)) {
      showToast('Please enter a valid 10-digit mobile number', 'error');
      return;
    }

    setIsLoading(true);
    try {
      // For demo purposes, using a static hash. In production, this should be generated securely
      const hash = 'YXoZgLBxl1A';
      
      const response = await apiService.checkMobileNumber(mobileNumber);
      // console.log("pageDatePrint====="+JSON.stringify(response))
      if (response.success && response.data) {
        const { isRegistered, isPinSet, message } = (response.data as any).response ?? (response.data as any);
        
        showToast(message, 'success');
        
        if (isRegistered) {
          // User is registered, show PIN input
          setShowPinInput(true);
          setShowOtpInput(false);
        } else {
          // User is not registered, show OTP input
          setShowOtpInput(true);
          setShowPinInput(false);
        }
      } else {
        showToast('Failed to verify mobile number', 'error');
      }
    } catch (error) {
      console.error('Error checking mobile number:', error);
      showToast('Network error. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePinSubmit = async () => {
    if (pin.length !== 4) {
      showToast('Please enter a 4-digit PIN', 'error');
      return;
    }

    setIsLoading(true);
    try {
      // Call login API with mobileNumber as email and pin as password
      const response = await apiService.loginUser(mobileNumber, pin);
      console.log(response, "responsecheckdsadfa")
      if (response.success) {
        //console.log("APIResponseDetails "+JSON.stringify(response.data!!))
        if(response.data ){
          const raw = `${mobileNumber}:${pin}`;
          const token = 'Basic ' + btoa(raw); 
          
          await login(token, response.data.response);
          showToast('Login successful!', 'success');
          router.replace('/home');
        }else{
          // console.log("pageDatePrint=====!200 "+JSON.stringify(response))
          showToast(response.error!! || 'Registration failed. Please try again.', 'error');
        }

      } else {
        // console.log("pageDatePrint=====else "+JSON.stringify(response))
        showToast(response.error || 'Invalid PIN. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error during PIN verification:', error);
      showToast('Invalid PIN. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (otp.length !== 6) {
      showToast('Please enter a 6-digit OTP', 'error');
      return;
    }

    setIsLoading(true);
    try {
      // Call login API with mobileNumber as email and otp as password
      const response = await apiService.loginUser(mobileNumber, otp);
      if (response.success && response.data) {
        const payload = (response.data as any).response;
        const tokenFromApi = payload?.token != null ? String(payload.token) : '';
        const user = payload?.user ?? payload;
        const token =
          tokenFromApi.length > 0
            ? tokenFromApi
            : 'Basic ' + btoa(`${mobileNumber}:${otp}`);
        if (user && typeof user === 'object') {
          await login(token, user);
          showToast('Registration successful!', 'success');
          router.replace('/home');
        } else {
          showToast(response.error || 'Invalid OTP. Please try again.', 'error');
        }
      } else {
        showToast(response.error || 'Invalid OTP. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error during OTP verification:', error);
      showToast('Invalid OTP. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = async () => {
    if (!skipEnabled) return;
    await loginAsGuest();
    router.replace('/home');
  };

  const handleBackToMobile = () => {
    setShowPinInput(false);
    setShowOtpInput(false);
    setPin('');
    setOtp('');
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: homeTheme.pageBg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.scrollInner}>
        <View style={styles.header}>
          <Image
            source={require('../assets/images/app_logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {loginBanners.length > 0 ? (
          <View style={styles.carouselWrap}>
            <Carousel
              loop
              width={Dimensions.get('window').width - 40}
              height={190}
              data={loginBanners}
              autoPlay
              autoPlayInterval={3500}
              scrollAnimationDuration={900}
              onSnapToItem={(index) => setActiveBannerIndex(index)}
              renderItem={({ item }) => (
                <View style={styles.bannerCard}>
                  <Image source={{ uri: item }} style={styles.bannerImage} resizeMode="cover" />
                </View>
              )}
            />

            <View style={styles.dotsRow}>
              {loginBanners.map((_, idx) => (
                <View
                  key={`dot-${idx}`}
                  style={[
                    styles.dot,
                    { backgroundColor: idx === activeBannerIndex ? homeTheme.primary : homeTheme.border },
                  ]}
                />
              ))}
            </View>
          </View>
        ) : null}

        <Text style={[styles.welcomeTitle, { color: homeTheme.primary }]}> 
          {welcomeMessage.length > 0 ? welcomeMessage : 'Welcome to Easy Daily'}
        </Text>

        {/* Login Form */}
        <View style={styles.formContainer}>
          {!showPinInput && !showOtpInput ? (
            // Mobile Number Input
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: homeTheme.surface,
                  color: homeTheme.text,
                  borderColor: homeTheme.border 
                }]}
                placeholder="Mobile number"
                placeholderTextColor={homeTheme.textSecondary}
                value={mobileNumber}
                onChangeText={(text) => {
                  // Only allow digits
                  const numericValue = text.replace(/[^0-9]/g, '');
                  setMobileNumber(numericValue);
                }}
                keyboardType="phone-pad"
                maxLength={10}
                editable={!isLoading}
              />
              <TouchableOpacity
                style={[styles.button, { backgroundColor: homeTheme.primary }]}
                onPress={handleMobileNumberSubmit}
                disabled={isLoading}
              >
                <Text style={[styles.buttonText, { color: homeTheme.toolbarText }]}>
                  {isLoading ? 'PLEASE WAIT...' : 'LOGIN'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : showPinInput ? (
            // PIN Input
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: homeTheme.text }]}>Enter PIN</Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: homeTheme.surface,
                  color: homeTheme.text,
                  borderColor: homeTheme.border 
                }]}
                placeholder="Enter 4-digit PIN"
                placeholderTextColor={homeTheme.textSecondary}
                value={pin}
                onChangeText={setPin}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                editable={!isLoading}
              />
              <TouchableOpacity
                style={[styles.button, { backgroundColor: homeTheme.primary }]}
                onPress={handlePinSubmit}
                disabled={isLoading}
              >
                <Text style={[styles.buttonText, { color: homeTheme.toolbarText }]}>
                  {isLoading ? 'Verifying...' : 'Login'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBackToMobile}
                disabled={isLoading}
              >
                <Text style={[styles.backButtonText, { color: homeTheme.primary }]}>
                  Back to Mobile Number
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            // OTP Input
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: homeTheme.text }]}>Enter OTP</Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: homeTheme.surface,
                  color: homeTheme.text,
                  borderColor: homeTheme.border 
                }]}
                placeholder="Enter 6-digit OTP"
                placeholderTextColor={homeTheme.textSecondary}
                value={otp}
                onChangeText={setOtp}
                keyboardType="numeric"
                maxLength={6}
                editable={!isLoading}
              />
              <TouchableOpacity
                style={[styles.button, { backgroundColor: homeTheme.primary }]}
                onPress={handleOtpSubmit}
                disabled={isLoading}
              >
                <Text style={[styles.buttonText, { color: homeTheme.toolbarText }]}>
                  {isLoading ? 'Verifying...' : 'Register'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBackToMobile}
                disabled={isLoading}
              >
                <Text style={[styles.backButtonText, { color: homeTheme.primary }]}>
                  Back to Mobile Number
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Skip Button */}
          {skipEnabled && !showPinInput && !showOtpInput && (
            <TouchableOpacity
              style={styles.skipButton}
              onPress={handleSkip}
            >
              <Text style={[styles.skipButtonText, { color: homeTheme.primary }]}>
                Skip
              </Text>
            </TouchableOpacity>
          )}
        </View>
        </View>
      </ScrollView>

      {/* Toast Message */}
      {/* <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        onHide={hideToast}
      /> */}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  scrollInner: {
    width: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: 10,
  },
  logo: {
    width: 140,
    height: 80,
    marginBottom: 4,
  },
  carouselWrap: {
    alignItems: 'center',
    marginBottom: 10,
    width: '100%',
  },
  bannerCard: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
    overflow: 'hidden',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  welcomeTitle: {
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.8,
  },
  formContainer: {
    paddingTop: 2,
    width: '100%',
  },
  inputContainer: {
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 12,
  },
  button: {
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  skipButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  skipButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default LoginScreen;