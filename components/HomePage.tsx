import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator, DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import ConfirmationDialog from '../components/ConfirmationDialog';
import SessionModeSelectionModal from '../components/SessionModeSelectionModal';

import { SESSION_KEYS } from '@/constants/apiEndpoints';
import { AppTheme, HomePageAPIModel, SliderList } from '@/models/homePageAPIModel/HomePageAPIModel';
import { apiService } from '@/services/apiService';
import appConfigService from '@/services/appConfigService';
import { resolveHomeTheme } from '@/utils/homeTheme';
import { getDeviceId, setUserSession } from '@/utils/sessionStorage';
import { persistTermsUrlFromHomeResponse } from '@/utils/termsConditionsUrl';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/useColorScheme';
import { useAuth } from './AuthContext';
import DeleteAccountScreen from './DeleteAccountScreen';
import { useLanguage } from './LanguageContext';
import { OrderHistoryScreen } from './OrderHistoryScreen';
import ProfileScreen from './ProfileScreen';
import RecipeCategoryScreen from './RecipeCategoryScreen';
import RecipeVideoPlayerScreen from './RecipeVideoPlayerScreen';
import SettingsScreen from './SettingsScreen';
import VideoBlogListScreen from './VideoBlogListScreen';
import { WalletScreen } from './WalletScreen';
import ComplaintsNavigator from './complaints/ComplaintsNavigator';
import HistoryNavigator from './history/HistoryNavigator';
import BillingHistoryScreen from './BillingHistoryScreen';
import MySubscriptionTabScreen from './MySubscriptionTabScreen';

/** Theme from app-version config (`appConfigService`); avoids prop/closure issues inside navigator screen render props. */
export const StoredAppThemeContext = createContext<AppTheme | null>(null);

export function useStoredAppTheme(): AppTheme | null {
  return useContext(StoredAppThemeContext);
}

// Placeholder screens
const Placeholder = ({ title }: { title: string }) => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text style={{ fontSize: 24 }}>{title}</Text>
  </View>
);

interface BannerItem {
  id: string;
  image: any;
}

interface AutoScrollingBannerProps {
  homePageData: HomePageAPIModel | null;
  /** Active pagination dot (from API theme primary). */
  activeDotColor?: string;
}

const AutoScrollingBanner = ({ homePageData, activeDotColor = '#007AFF' }: AutoScrollingBannerProps) => {
  const width = Dimensions.get('window').width;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const sliderList = homePageData?.response?.sliderList ?? [];
  const cardPad = 12;
  const carouselWidth = width - cardPad * 2;
  const carouselHeight = carouselWidth / 2;

  const renderItem = ({ item }: { item: SliderList }) => (
    <View style={[styles.bannerItem, { width: carouselWidth, height: carouselHeight }]}>
      <Image
        source={{ uri: item.sliderImageUrl || 'https://via.placeholder.com/600x300' }}
        style={styles.bannerImage}
      />
    </View>
  );

  return (
    <View style={styles.bannerCarouselOuter}>
      <TouchableWithoutFeedback onPressIn={() => setIsPaused(true)} onPressOut={() => setIsPaused(false)}>
        <View>
          <Carousel
            loop
            width={carouselWidth}
            height={carouselHeight}
            autoPlay={!isPaused}
            data={sliderList}
            scrollAnimationDuration={1000}
            onSnapToItem={(index) => setActiveIndex(index)}
            renderItem={renderItem}
          />

          <View style={styles.paginationContainer}>
            <View style={styles.paginationRow}>
              {sliderList.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.paginationDot,
                    index === activeIndex
                      ? [styles.paginationDotActive, { backgroundColor: activeDotColor }]
                      : styles.paginationDotInactive,
                  ]}
                />
              ))}
            </View>
          </View>
        </View>

      </TouchableWithoutFeedback>
    </View>
  );
};

// Custom Drawer Content
const CustomDrawerContent = (props: any) => {
  const { language } = useLanguage();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { logoutWithAPI, userData } = useAuth();
  const router = useRouter();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [appVersion, setAppVersion] = useState('N/A');
  const storedTheme = useStoredAppTheme();
  const scheme = (colorScheme ?? 'light') as 'light' | 'dark';
  const ht = resolveHomeTheme(storedTheme, scheme);



  const handleLogout = async () => {
    setShowLogoutDialog(false);
    await logoutWithAPI();
    router.replace('/login');
  };

  return (
    <>
      <DrawerContentScrollView {...props}>
        <View style={[styles.drawerHeader, { backgroundColor: ht.primary }]}>
          <View style={styles.drawerAvatar} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.drawerName, { color: ht.toolbarText }]} numberOfLines={1}>
              {String(
                (userData as any)?.fullName ??
                (userData as any)?.name ??
                (userData as any)?.user?.name ??
                'Guest',
              )}
            </Text>
            <Text style={[styles.drawerPhone, { color: 'rgba(255,255,255,0.88)' }]} numberOfLines={1}>
              {String((userData as any)?.mobileNumber ?? (userData as any)?.mobile ?? (userData as any)?.phone ?? '')}
            </Text>
          </View>
        </View>

        {/* Default Drawer Items */}
        <DrawerItem
          label="Home"
          icon={({ color, size }) => <Ionicons name="home" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Home')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="My Subscriptions"
          icon={({ color, size }) => <Ionicons name="refresh" size={size} color={color} />}
          onPress={() => props.navigation.navigate('My Subscriptions')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Customize Your Subscription"
          icon={({ color, size }) => <MaterialIcons name="event" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Customize Your Subscription')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Cart"
          icon={({ color, size }) => <Ionicons name="cart" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Cart')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Weekly Menu"
          icon={({ color, size }) => <MaterialIcons name="grid-on" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Weekly Menu')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Order History"
          icon={({ color, size }) => <MaterialIcons name="restaurant" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Order History')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Favorite"
          icon={({ color, size }) => <Ionicons name="heart-outline" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Favorite')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Wallet"
          icon={({ color, size }) => <Ionicons name="wallet-outline" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Wallet')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Profile"
          icon={({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Profile')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Recipe"
          icon={({ color, size }) => <Ionicons name="play-circle-outline" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Recipe')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="How To Use App"
          icon={({ color, size }) => <Ionicons name="help-circle-outline" size={size} color={color} />}
          onPress={() => props.navigation.navigate('How To Use App')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Refer & Earn"
          icon={({ color, size }) => <MaterialIcons name="people" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Refer & Earn')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="My Orders"
          icon={({ color, size }) => <MaterialIcons name="assignment" size={size} color={color} />}
          onPress={() => props.navigation.navigate('My Orders')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="My Deliveries"
          icon={({ color, size }) => <MaterialCommunityIcons name="truck-delivery" size={size} color={color} />}
          onPress={() => props.navigation.navigate('My Deliveries')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Privacy Policy"
          icon={({ color, size }) => <MaterialIcons name="description" size={size} color={color} />}
          onPress={() => props.navigation.navigate('Privacy Policy')}
          labelStyle={styles.drawerLabel}
        />
        <DrawerItem
          label="Contact Us"
          icon={({ color, size }) => <Ionicons name="headset-outline" size={size} color={color} />}
          onPress={() => router.push('/contactUs')}
          labelStyle={styles.drawerLabel}
        />

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Logout Section */}
        <DrawerItem
          label="Logout"
          icon={({ color, size }) => <Ionicons name="log-out-outline" size={size} color="#dc3545" />}
          onPress={() => setShowLogoutDialog(true)}
          labelStyle={[styles.logoutLabel, { color: '#dc3545' }]}
        />

        {/* Version Info */}
        <View style={styles.versionContainer}>
          <Text style={[styles.versionText, { color: colors.textSecondary }]}>v{appVersion}</Text>
        </View>
      </DrawerContentScrollView>

      {/* Logout Confirmation Dialog */}
      <ConfirmationDialog
        visible={showLogoutDialog}
        title="Confirm Logout"
        message="Are you sure you want to logout? You will need to login again to access the app."
        confirmText="Logout"
        cancelText="Cancel"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutDialog(false)}
      />
    </>
  );
};

/** Tab label that scales down so long words (e.g. Subscriptions) stay on one line without ellipsis. */
function BottomTabFitLabel({ color, label }: { color: string; label: string }) {
  return (
    <View style={bottomTabStyles.labelWrap}>
      <Text
        style={[bottomTabStyles.labelText, { color }]}
        adjustsFontSizeToFit
        minimumFontScale={0.62}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const bottomTabStyles = StyleSheet.create({
  labelWrap: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 1,
    marginBottom: 2,
  },
  labelText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});

const TAB_ICON = 22;

// Bottom Tabs
const Tab = createBottomTabNavigator();
export function BottomTabs({
  homePageData,
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  drawerHeaderTitle,
  showDrawerBackButton,
  onDrawerBackPress,
  drawerHeaderRight,
  vendorInfo,
  cartBadge,
  notifyBadge,
  headerTitleStr,
}: {
  homePageData: HomePageAPIModel;
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  drawerHeaderTitle: string;
  showDrawerBackButton: boolean;
  onDrawerBackPress: (() => void) | null;
  drawerHeaderRight: React.ReactNode | null;
  vendorInfo: any | null;
  cartBadge: string;
  notifyBadge: string;
  headerTitleStr: string;
}) {
  const colorScheme = useColorScheme();
  const scheme = colorScheme ?? 'light';
  const insets = useSafeAreaInsets();
  const storedTheme = useStoredAppTheme();
  // App's selected theme should drive the UI; API theme is fallback only.
  const ht = resolveHomeTheme(storedTheme, scheme, homePageData.response.appTheme);

  const [showBottomTabBar, setShowBottomTabBar] = React.useState(true);
  const navigation = useNavigation<any>();
  const router = useRouter();

  React.useEffect(() => {
    const parent = navigation.getParent();
    if (parent) {
      parent.setOptions({
        headerLeft: () => {
          if (showDrawerBackButton) {
            return (
              <TouchableOpacity
                onPress={() => {
                  if (onDrawerBackPress) {
                    onDrawerBackPress();
                  } else {
                    navigation.goBack();
                  }
                }}
                style={{ marginLeft: 16, padding: 6, justifyContent: 'center', alignItems: 'center' }}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={24} color={ht.toolbarText || '#FFFFFF'} />
              </TouchableOpacity>
            );
          }
          return (
            <TouchableOpacity
              onPress={() => navigation.toggleDrawer()}
              style={{ marginLeft: 16, padding: 6, justifyContent: 'center', alignItems: 'center' }}
              activeOpacity={0.8}
            >
              <Ionicons name="menu" size={24} color={ht.toolbarText || '#FFFFFF'} />
            </TouchableOpacity>
          );
        },
        headerTitle: () => (
          <Text
            numberOfLines={1}
            style={{
              color: ht.toolbarText,
              fontWeight: '800',
              fontSize: 16,
              maxWidth: Dimensions.get('window').width * 0.75,
            }}
          >
            {drawerHeaderTitle || headerTitleStr}
          </Text>
        ),
        headerRight: () => {
          if (drawerHeaderRight) {
            return drawerHeaderRight;
          }
          return (
            <View style={{ marginRight: 10, flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.85} onPress={() => router.push('/cart')}>
                <Ionicons name="cart-outline" size={22} color={ht.toolbarText} />
                {cartBadge && cartBadge !== '0' ? (
                  <View style={[styles.headerBadge, { backgroundColor: ht.badge }]}>
                    <Text style={styles.headerBadgeText}>{cartBadge.length > 2 ? '9+' : cartBadge}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
              <TouchableOpacity style={[styles.headerIconBtn, { marginLeft: 10 }]} activeOpacity={0.85}>
                <Ionicons name="notifications-outline" size={22} color={ht.toolbarText} />
                {notifyBadge && notifyBadge !== '0' ? (
                  <View style={[styles.headerBadge, { backgroundColor: ht.badge }]}>
                    <Text style={styles.headerBadgeText}>{notifyBadge.length > 2 ? '9+' : notifyBadge}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
              <Ionicons name="wallet-outline" size={22} color={ht.toolbarText} style={{ marginLeft: 10 }} />
            </View>
          );
        }
      });
    }
  }, [navigation, showDrawerBackButton, onDrawerBackPress, drawerHeaderTitle, drawerHeaderRight, ht, cartBadge, notifyBadge, vendorInfo, headerTitleStr, router]);

  const resetDrawerHeader = React.useCallback(() => {
    setDrawerHeaderTitle('');
    setShowDrawerBackButton(false);
    setOnDrawerBackPress(null);
    setDrawerHeaderRight(null);
  }, [setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress, setDrawerHeaderRight]);

  return (
    <SafeAreaProvider>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: ht.toolbarText,
          tabBarInactiveTintColor: 'rgba(255, 255, 255, 0.72)',
          tabBarStyle: {
            height: 62 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 6),
            paddingTop: 6,
            backgroundColor: ht.primary,
            borderTopWidth: 0,
            elevation: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            display: showBottomTabBar ? 'flex' : 'none',
          },
          tabBarItemStyle: {
            paddingHorizontal: 0,
            paddingVertical: 0,
          },
          tabBarIconStyle: {
            marginBottom: 0,
          },
        }}
      >
        <Tab.Screen
          name="Home"
          listeners={{
            focus: () => {
              resetDrawerHeader();
              setShowBottomTabBar(true);
            },
          }}
          options={{
            title: 'Home',
            tabBarIcon: ({ color }) => <Ionicons name="home" size={TAB_ICON} color={color} />,
            tabBarLabel: ({ color }) => <BottomTabFitLabel color={color} label="Home" />,
          }}
        >
          {() => <HomeTabContent homePageData={homePageData} />}
        </Tab.Screen>
        <Tab.Screen
          name="MySubscription"
          listeners={{
            focus: () => {
              setShowBottomTabBar(true);
            },
          }}
          options={{
            title: 'Subscription',
            tabBarIcon: ({ color }) => <MaterialCommunityIcons name="cup-water" size={TAB_ICON} color={color} />,
            tabBarLabel: ({ color }) => <BottomTabFitLabel color={color} label="Subscription" />,
          }}
        >{({ navigation }) => (
          <MySubscriptionTabScreen
            setDrawerHeaderTitle={setDrawerHeaderTitle}
            setShowDrawerBackButton={setShowDrawerBackButton}
            setOnDrawerBackPress={setOnDrawerBackPress}
            setDrawerHeaderRight={setDrawerHeaderRight}
            onBack={() => navigation.navigate('Home')}
          />
        )}</Tab.Screen>
        <Tab.Screen
          name="MyBillings"
          listeners={{
            focus: () => {
              setShowBottomTabBar(true);
            },
          }}
          options={{
            title: 'Billings',
            tabBarIcon: ({ color }) => <MaterialCommunityIcons name="cash-multiple" size={TAB_ICON} color={color} />,
            tabBarLabel: ({ color }) => <BottomTabFitLabel color={color} label="Billings" />,
          }}
        >{() => (
          <BillingHistoryScreen
            setDrawerHeaderTitle={setDrawerHeaderTitle}
            setShowDrawerBackButton={setShowDrawerBackButton}
            setOnDrawerBackPress={setOnDrawerBackPress}
            setDrawerHeaderRight={setDrawerHeaderRight}
            setShowBottomTabBar={setShowBottomTabBar}
          />
        )}</Tab.Screen>
        <Tab.Screen
          name="History"
          listeners={{
            focus: () => {
              setShowBottomTabBar(true);
            },
          }}
          options={{
            title: 'History',
            tabBarIcon: ({ color }) => <MaterialCommunityIcons name="truck-delivery-outline" size={TAB_ICON} color={color} />,
            tabBarLabel: ({ color }) => <BottomTabFitLabel color={color} label="History" />,
          }}
        >
          {() => (
            <HistoryNavigator
              setDrawerHeaderTitle={setDrawerHeaderTitle}
              setShowDrawerBackButton={setShowDrawerBackButton}
              setOnDrawerBackPress={setOnDrawerBackPress}
              setDrawerHeaderRight={setDrawerHeaderRight}
              setShowBottomTabBar={setShowBottomTabBar}
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Complaints"
          listeners={{
            focus: () => {
              setShowBottomTabBar(true);
            },
          }}
          options={{
            title: 'Complaints',
            tabBarIcon: ({ color }) => <MaterialCommunityIcons name="file-document-outline" size={TAB_ICON} color={color} />,
            tabBarLabel: ({ color }) => <BottomTabFitLabel color={color} label="Complaints" />,
          }}
        >
          {() => (
            <ComplaintsNavigator
              setDrawerHeaderTitle={setDrawerHeaderTitle}
              setShowDrawerBackButton={setShowDrawerBackButton}
              setOnDrawerBackPress={setOnDrawerBackPress}
              setShowBottomTabBar={setShowBottomTabBar}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </SafeAreaProvider>
  );
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

function HomeTabContent({ homePageData }: { homePageData: HomePageAPIModel }) {
  const colorScheme = useColorScheme();
  const scheme = colorScheme ?? 'light';
  const colors = Colors[scheme];
  const { width } = Dimensions.get('window');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [sessionModalVisible, setSessionModalVisible] = useState(false);
  const storedTheme = useStoredAppTheme();

  const response = homePageData.response;
  // App's selected theme should drive the UI; API theme is fallback only.
  const ht = resolveHomeTheme(storedTheme, scheme, response.appTheme);

  const goToProductList = (args: { categoryId: string; productMainCategoryId: string; categoryName: string }) => {
    router.push({
      pathname: '/productList',
      params: args,
    });
  };

  const fabClearance = 100;
  const pagePad = 12;
  const gridGap = 8;
  const cols = 4;
  const gridCellW = (width - pagePad * 2 - gridGap * (cols - 1)) / cols;
  const mainList = response.mainCategoryList ?? [];
  const mainRows = chunkArray(mainList, cols);
  const specialOffers = response.specialOfferList ?? [];
  const offerCarouselWidth = width * 0.88;
  const offerCarouselHeight = 240;
  // console.log(JSON.stringify(mainList, null, 2), "mainList=============");
  const viewAllMain = () => {
    const first = mainList[0];
    goToProductList({
      categoryId: '0',
      productMainCategoryId: first ? String(first.productMainCategoryId) : '0',
      categoryName: first ? String(first.productMainCategoryName) : 'Categories',
    });
  };

  const formatPriceRow = (item: { price?: string; mrpPrice?: string; netWeight?: string; metric?: unknown }) => {
    const mrp =
      item.mrpPrice &&
      String(item.mrpPrice).trim() !== '' &&
      String(item.mrpPrice) !== String(item.price);
    const unit = [item.netWeight, item.metric].filter((x) => x != null && String(x) !== '').join(' ');
    return { mrp, unit };
  };

  return (
    <View style={[styles.homeRoot, { backgroundColor: ht.pageBg }]}>
      <ScrollView
        style={{ flex: 1 }}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: fabClearance + insets.bottom }}
      >
        <View>
          <View style={[styles.searchBarContainer, { backgroundColor: ht.primary }]}>
            <TouchableOpacity
              onPress={() =>
                goToProductList({
                  categoryId: '-1',
                  productMainCategoryId: '0',
                  categoryName: 'Search your products...',
                })
              }
              style={[
                styles.searchBar,
                {
                  backgroundColor: ht.surface,
                  borderColor: ht.primary,
                  borderWidth: 1.5,
                },
              ]}
              activeOpacity={0.85}
            >
              <Ionicons name="search-outline" size={20} color={ht.textSecondary} style={styles.searchIcon} />
              <Text style={[styles.searchText, { color: ht.textSecondary }]}>Search your products...</Text>
            </TouchableOpacity>
          </View>

          <AutoScrollingBanner homePageData={homePageData} activeDotColor={ht.primary} />

          {response.mainCategoryListView && mainList.length > 0 && (
            <View style={styles.mainCategoryGrid}>
              {mainList.map((item, idx) => {
                const name = String(item.productMainCategoryName ?? '');
                const url = String(item.productMainCategoryImageUrl || item.productMainCategoryWebImageUrl || '').trim();

                return (
                  <TouchableOpacity
                    key={`pill-${item.productMainCategoryId}-${idx}`}
                    style={[
                      styles.categoryPill,
                      {
                        borderColor: ht.border,
                        backgroundColor: ht.surface,
                      },
                    ]}
                    activeOpacity={0.88}
                    onPress={() =>
                      goToProductList({
                        categoryId: '0',
                        productMainCategoryId: String(item.productMainCategoryId),
                        categoryName: name,
                      })
                    }
                  >
                    <Image
                      source={url ? { uri: url } : require('../assets/images/app_logo.png')}
                      style={styles.categoryImage}
                      resizeMode="cover"
                    />

                    <Text
                      style={[styles.categoryPillText, { color: ht.text }]}
                      numberOfLines={1}
                    >
                      {name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {response.mainCategoryListView && mainList.length > 0 && (
            <View style={[styles.flutterSection, { paddingHorizontal: pagePad }]}>
              <View style={styles.flutterSectionHead}>
                <Text style={[styles.flutterSectionTitle, { color: ht.text }]}>Categories</Text>
                <TouchableOpacity onPress={viewAllMain} hitSlop={8}>
                  <Text style={[styles.viewAllLink, { color: ht.primary }]}>View all</Text>
                </TouchableOpacity>
              </View>
              {mainRows.map((row, ri) => (
                <View key={`row-${ri}`} style={[styles.categoryGridRow, { gap: gridGap, marginBottom: gridGap }]}>
                  {row.map((item) => (
                    <TouchableOpacity
                      key={String(item.productMainCategoryId)}
                      style={[
                        styles.categoryGridTile,
                        {
                          width: gridCellW,
                          backgroundColor: ht.surface,
                          borderColor: ht.border,
                        },
                      ]}
                      activeOpacity={0.88}
                      onPress={() =>
                        goToProductList({
                          categoryId: '0',
                          productMainCategoryId: String(item.productMainCategoryId),
                          categoryName: String(item.productMainCategoryName),
                        })
                      }
                    >
                      {(() => {
                        const url = String(item.productMainCategoryImageUrl || '').trim();
                        return (
                          <Image
                            source={url ? { uri: url } : require('../assets/images/app_logo.png')}
                            style={styles.categoryGridImage}
                            resizeMode="cover"
                          />
                        );
                      })()}
                      <Text style={[styles.categoryGridLabel, { color: ht.text }]} numberOfLines={2}>
                        {item.productMainCategoryName}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </View>
          )}

          {response.productCategoryList && response.productCategoryList.length > 0 && (
            <View style={[styles.flutterSection, { paddingHorizontal: pagePad, paddingTop: 4 }]}>
              <Text style={[styles.flutterSectionTitle, { color: ht.text, marginBottom: 10 }]}>Sub categories</Text>
              <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false}>
                {response.productCategoryList.map((item, idx) => (
                  <TouchableOpacity
                    key={`sub-${item.productCategoryId}-${idx}`}
                    style={[styles.subCatChip, { backgroundColor: ht.surface, borderColor: ht.border }]}
                    activeOpacity={0.88}
                    onPress={() =>
                      goToProductList({
                        categoryId: String(item.productCategoryId),
                        productMainCategoryId: String(item.productMainCategoryId),
                        categoryName: String(item.productCategoryName),
                      })
                    }
                  >
                    <View style={[styles.subCatChipAvatar, { borderColor: ht.border }]}>
                      <Image
                        source={
                          String(item.productCategoryImageUrl || '').trim()
                            ? { uri: String(item.productCategoryImageUrl).trim() }
                            : require('../assets/images/app_logo.png')
                        }
                        style={styles.subCatChipImg}
                        resizeMode="cover"
                      />
                    </View>
                    <Text style={[styles.subCatChipLabel, { color: ht.text }]} numberOfLines={2}>
                      {item.productCategoryName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {response.FeaturedProductsView && response.featureList && response.featureList.length > 0 && (
            <View style={[styles.flutterSection, { paddingHorizontal: pagePad }]}>
              <Text style={[styles.flutterSectionTitle, { color: ht.text, marginBottom: 12 }]}>Featured Products</Text>
              <FlatList
                data={response.featureList}
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.featureId.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.featuredProductCard,
                      {
                        width: width * 0.88,
                        backgroundColor: ht.featuredTint,
                        borderColor: ht.border,
                      },
                    ]}
                    onPress={() =>
                      goToProductList({
                        categoryId: String(item.featureCategoryId),
                        productMainCategoryId: '0',
                        categoryName: 'Featured Products',
                      })
                    }
                  >
                    <Image
                      source={{ uri: item.featureImageUrl || 'https://via.placeholder.com/300x150' }}
                      style={styles.featuredProductImage}
                      resizeMode="cover"
                    />
                    <View style={styles.featuredProductInfo}>
                      <Text style={[styles.featuredProductName, { color: ht.text }]}>{item.featureName}</Text>
                      <Text style={[styles.featuredProductDescription, { color: ht.textSecondary }]}>
                        {item.featureDescription}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}

          {response.offerView && specialOffers.length > 0 && (
            <View style={[styles.flutterSection, { paddingHorizontal: pagePad }]}>
              <Text style={[styles.flutterSectionTitle, { color: ht.text, marginBottom: 12 }]}>Exclusive offers for you</Text>
              <View style={styles.offerCarouselWrap}>
                <Carousel
                  loop={specialOffers.length > 1}
                  autoPlay={specialOffers.length > 1}
                  autoPlayInterval={3000}
                  width={offerCarouselWidth}
                  height={offerCarouselHeight}
                  data={specialOffers}
                  scrollAnimationDuration={900}
                  renderItem={({ item: o }) => (
                  <View
                    key={String(o.specialOfferId)}
                    style={[styles.offerCard, styles.offerCarouselCard, { width: offerCarouselWidth, backgroundColor: ht.surface, borderColor: ht.border }]}
                  >
                    {o.specialOfferImageUrl ? (
                      <Image source={{ uri: o.specialOfferImageUrl }} style={styles.offerImage} resizeMode="cover" />
                    ) : null}
                    <View style={{ padding: 12 }}>
                      <Text style={[styles.featuredProductName, { color: ht.text }]}>{o.specialOfferName}</Text>
                      {!!o.specialOfferDescription && (
                        <Text style={[styles.featuredProductDescription, { color: ht.textSecondary }]}>
                          {o.specialOfferDescription}
                        </Text>
                      )}
                    </View>
                  </View>
                  )}
                />
              </View>
            </View>
          )}

          {response.newProductsView && response.newProducts && response.newProducts.newProductsList && response.newProducts.newProductsList.length > 0 && (
            <View style={[styles.flutterSection, { paddingHorizontal: pagePad }]}>
              <View style={styles.flutterSectionHead}>
                <Text style={[styles.flutterSectionTitle, { color: ht.text, marginBottom: 0 }]}>New Products</Text>
                <TouchableOpacity
                  onPress={() =>
                    goToProductList({
                      categoryId: String(response.newProducts?.newProductCatId ?? '0'),
                      productMainCategoryId: String(response.newProducts?.newProductCatId ?? '0'),
                      categoryName: 'New Products',
                    })
                  }
                  hitSlop={8}
                >
                  <Text style={[styles.viewAllLink, { color: ht.primary }]}>View more</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                data={response.newProducts.newProductsList}
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={{ paddingTop: 12 }}
                renderItem={({ item }) => {
                  const { mrp, unit } = formatPriceRow(item);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.productCard,
                        { width: width * 0.42, backgroundColor: ht.surface, borderColor: ht.border },
                      ]}
                    >
                      <Image source={{ uri: item.imageURL || 'https://via.placeholder.com/100' }} style={styles.productImage} resizeMode="cover" />
                      <View style={styles.productInfo}>
                        <Text style={[styles.productName, { color: ht.text }]} numberOfLines={2}>
                          {item.name}
                        </Text>
                        {!!unit && <Text style={[styles.productDetails, { color: ht.textSecondary }]}>{unit}</Text>}
                        <View style={styles.priceRow}>
                          {mrp ? <Text style={[styles.mrpText, { color: ht.textSecondary }]}>₹{item.mrpPrice}</Text> : null}
                          <Text style={[styles.productPrice, { color: ht.text }]}>₹{item.price}</Text>
                        </View>
                        {item.stockQuantity === 0 && (
                          <View style={styles.outOfStockOverlay}>
                            <Text style={[styles.outOfStockText, { color: colors.error }]}>Out of stock</Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          )}

          {response.futureProductView && response.futureProductList && response.futureProductList.length > 0 && (
            <View style={[styles.flutterSection, { paddingHorizontal: pagePad }]}>
              <Text style={[styles.flutterSectionTitle, { color: ht.text, marginBottom: 12 }]}>New Launch Products</Text>
              <FlatList
                data={response.futureProductList}
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => {
                  const { mrp, unit } = formatPriceRow(item);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.newLaunchProductCard,
                        { width: width * 0.42, backgroundColor: ht.surface, borderColor: ht.border },
                      ]}
                    >
                      <Image source={{ uri: item.imageURL || 'https://via.placeholder.com/100' }} style={styles.newLaunchProductImage} resizeMode="cover" />
                      <View style={styles.newLaunchProductInfo}>
                        <Text style={[styles.newLaunchProductName, { color: ht.primary }]} numberOfLines={2}>
                          {item.name}
                        </Text>
                        {!!unit && (
                          <Text style={[styles.newLaunchProductDetails, { color: ht.textSecondary }]}>{unit}</Text>
                        )}
                        <View style={styles.priceRow}>
                          {mrp ? <Text style={[styles.mrpText, { color: ht.textSecondary }]}>₹{item.mrpPrice}</Text> : null}
                          <Text style={[styles.newLaunchProductPrice, { color: ht.text }]}>₹{item.price}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          )}

          {response.topProductsView && response.topSellingProducts && response.topSellingProducts.topProductsList && response.topSellingProducts.topProductsList.length > 0 && (
            <View style={[styles.flutterSection, { paddingHorizontal: pagePad }]}>
              <View style={styles.flutterSectionHead}>
                <Text style={[styles.flutterSectionTitle, { color: ht.text, marginBottom: 0 }]}>Top Selling Products</Text>
                <TouchableOpacity
                  onPress={() =>
                    goToProductList({
                      categoryId: String(response.topSellingProducts?.topProductCatId ?? '0'),
                      productMainCategoryId: '',
                      categoryName: 'Top Selling',
                    })
                  }
                  hitSlop={8}
                >
                  <Text style={[styles.viewAllLink, { color: ht.primary }]}>View more</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                data={response.topSellingProducts.topProductsList}
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={{ paddingTop: 12 }}
                renderItem={({ item }) => {
                  const { mrp, unit } = formatPriceRow(item);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.topSellingProductCard,
                        { width: width * 0.42, backgroundColor: ht.surface, borderColor: ht.border },
                      ]}
                    >
                      <Image source={{ uri: item.imageURL || 'https://via.placeholder.com/100' }} style={styles.topSellingProductImage} resizeMode="cover" />
                      <View style={styles.topSellingProductInfo}>
                        <Text style={[styles.topSellingProductName, { color: ht.text }]} numberOfLines={2}>
                          {item.name}
                        </Text>
                        {!!unit && (
                          <Text style={[styles.topSellingProductDetails, { color: ht.textSecondary }]}>{unit}</Text>
                        )}
                        <View style={styles.priceRow}>
                          {mrp ? <Text style={[styles.mrpText, { color: ht.textSecondary }]}>₹{item.mrpPrice}</Text> : null}
                          <Text style={[styles.topSellingProductPrice, { color: ht.text }]}>₹{item.price}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Choose delivery session"
        activeOpacity={0.85}
        onPress={() => setSessionModalVisible(true)}
        style={[
          styles.sessionFab,
          {
            backgroundColor: ht.primary,
            bottom: 14 + insets.bottom,
          },
        ]}
      >
        <MaterialCommunityIcons name="truck-delivery-outline" size={30} color={ht.toolbarText} />
      </TouchableOpacity>

      <SessionModeSelectionModal
        visible={sessionModalVisible}
        onClose={() => setSessionModalVisible(false)}
        onSaved={() => setSessionModalVisible(false)}
      />
    </View>
  );
}

// Drawer
const Drawer = createDrawerNavigator();

export const HomePageContext = React.createContext<{
  homePageData: HomePageAPIModel | null;
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  drawerHeaderTitle: string;
  showDrawerBackButton: boolean;
  onDrawerBackPress: (() => void) | null;
  drawerHeaderRight: React.ReactNode | null;
  vendorInfo: any | null;
  cartBadge: string;
  notifyBadge: string;
  headerTitleStr: string;
} | null>(null);

function BottomTabsWrapper() {
  const context = React.useContext(HomePageContext);
  if (!context || !context.homePageData) return null;
  return (
    <BottomTabs
      homePageData={context.homePageData}
      setDrawerHeaderTitle={context.setDrawerHeaderTitle}
      setShowDrawerBackButton={context.setShowDrawerBackButton}
      setOnDrawerBackPress={context.setOnDrawerBackPress}
      setDrawerHeaderRight={context.setDrawerHeaderRight}
      drawerHeaderTitle={context.drawerHeaderTitle}
      showDrawerBackButton={context.showDrawerBackButton}
      onDrawerBackPress={context.onDrawerBackPress}
      drawerHeaderRight={context.drawerHeaderRight}
      vendorInfo={context.vendorInfo}
      cartBadge={context.cartBadge}
      notifyBadge={context.notifyBadge}
      headerTitleStr={context.headerTitleStr}
    />
  );
}

export default function HomePage() {
  const { language } = useLanguage();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { width } = Dimensions.get('window');
  const router = useRouter();
  const { authToken, loading: authLoading, isGuest, userData } = useAuth();
  const [loading, setLoading] = useState(true);
  const [homePageData, setHomePageData] = useState<HomePageAPIModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [configTheme, setConfigTheme] = useState<AppTheme | null>(null);
  const [vendorInfo, setVendorInfo] = useState<any | null>(null);
  const [drawerHeaderTitle, setDrawerHeaderTitle] = useState<string>('');
  const [showDrawerBackButton, setShowDrawerBackButton] = useState<boolean>(false);
  const [onDrawerBackPress, setOnDrawerBackPress] = useState<(() => void) | null>(null);
  const [drawerHeaderRight, setDrawerHeaderRight] = useState<React.ReactNode | null>(null);

  /** Only identity/auth changes should refetch home — not full `userData` (e.g. Profile persistUser) or Drawer remounts reset to Home. */
  const homePageUserKey = useMemo(() => {
    if (isGuest) return 'guest';
    const id = (userData as any)?.id ?? (userData as any)?.user?.id;
    return id != null && String(id).length > 0 ? String(id) : '';
  }, [isGuest, (userData as any)?.id, (userData as any)?.user?.id]);

  useEffect(() => {
    const hydrateConfig = async () => {
      const [theme, vendor] = await Promise.all([
        appConfigService.getSelectedTheme(),
        appConfigService.getVendorInfo(),
      ]);
      setConfigTheme((theme as AppTheme | null) ?? null);
      setVendorInfo(vendor ?? null);

      // Safety fallback: if app-version config wasn't cached yet, fetch once and hydrate title/theme.
      if (!vendor) {
        try {
          const versionRes = await apiService.getAppVersion();
          const appData = versionRes?.data?.response;
          if (versionRes?.success && appData) {
            await appConfigService.storeAppConfig(appData);
            setConfigTheme((await appConfigService.getSelectedTheme()) ?? null);
            setVendorInfo((await appConfigService.getVendorInfo()) ?? null);
          }
        } catch (e) {
          console.warn('Unable to hydrate app version config for header title:', e);
        }
      }
    };

    void hydrateConfig();
  }, []);

  const isFocused = useIsFocused();

  useEffect(() => {
    if (authLoading || !isFocused) {
      return; // Wait for authentication status to load and only refresh when Home is visible
    }

    const fetchHomePageData = async () => {
      setLoading(true);
      setError(null);

      const guestFromStorage = (await AsyncStorage.getItem(SESSION_KEYS.IS_GUEST)) === 'true';
      const guestSession = isGuest || guestFromStorage;
      const sessionId =
        (userData as any)?.sessionId ??
        (userData as any)?.user?.id ??
        (userData as any)?.id ??
        getDeviceId();

      try {
        const response = await apiService.homePage({
          authToken: guestSession ? null : authToken,
          lat: '',
          lng: '',
          sessionId,
        });
        if (response.success && response.data) {
          setHomePageData(response.data);
          const inner = (response.data as any)?.response;
          if (inner && typeof inner === 'object') {
            await persistTermsUrlFromHomeResponse(inner);
          }
          const sessionObj = (response.data as any)?.response?.userSession ?? (response.data as any)?.userSession ?? null;
          if (sessionObj) {
            await setUserSession(sessionObj);
          }
        } else {
          setError(response.error || 'Failed to fetch homepage data.');
        }
      } catch (err) {
        setError('Network error or failed to fetch data.');
        console.error('Error fetching homepage data:', err);
      } finally {
        setLoading(false);
      }
    };

    void fetchHomePageData();
  }, [authToken, authLoading, isGuest, homePageUserKey, isFocused]);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <Text style={{ color: colors.error, fontSize: 16 }}>Error: {error}</Text>
        <TouchableOpacity onPress={() => router.replace('/login')} style={{ marginTop: 20, padding: 10, backgroundColor: colors.error, borderRadius: 5 }}>
          <Text style={{ color: colors.buttonText }}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!homePageData) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }} />
    );
  }

  const { response } = homePageData;
  const scheme = colorScheme ?? 'light';
  const packageAppName = Constants.expoConfig?.name ?? 'Easy Daily';
  // App's selected theme should drive the UI; API theme is fallback only.
  const ht = resolveHomeTheme(configTheme, scheme, response.appTheme);
  const headerTitleStr =
    String(vendorInfo?.vendorBrandName ?? '').trim() || packageAppName;
  const cartBadge = String(response.cartCount ?? '').trim();
  const notifyBadge =
    response.collectedCount > 0
      ? String(response.collectedCount)
      : String(response.remainingCount ?? '').trim();

  return (
    <StoredAppThemeContext.Provider value={configTheme}>
      <HomePageContext.Provider
        value={{
          homePageData,
          setDrawerHeaderTitle,
          setShowDrawerBackButton,
          setOnDrawerBackPress,
          setDrawerHeaderRight,
          drawerHeaderTitle,
          showDrawerBackButton,
          onDrawerBackPress,
          drawerHeaderRight,
          vendorInfo,
          cartBadge,
          notifyBadge,
          headerTitleStr,
        }}
      >
        <Drawer.Navigator
        initialRouteName="Home"
        drawerContent={(props) => <CustomDrawerContent {...props} />}
        screenOptions={({ navigation, route }) => ({
          drawerActiveTintColor: ht.primary,
          headerShown: true,
          headerStyle: {
            backgroundColor: ht.primary,
          },
          headerTintColor: ht.toolbarText,
          headerTitleAlign: 'left',
          headerLeft: () => {
            if (showDrawerBackButton) {
              return (
                <TouchableOpacity
                  onPress={() => {
                    if (onDrawerBackPress) {
                      onDrawerBackPress();
                    } else {
                      navigation.goBack();
                    }
                  }}
                  style={{ marginLeft: 16, padding: 6, justifyContent: 'center', alignItems: 'center' }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="arrow-back" size={24} color={ht.toolbarText || '#FFFFFF'} />
                </TouchableOpacity>
              );
            }
            return (
              <TouchableOpacity
                onPress={() => navigation.toggleDrawer()}
                style={{ marginLeft: 16, padding: 6, justifyContent: 'center', alignItems: 'center' }}
                activeOpacity={0.8}
              >
                <Ionicons name="menu" size={24} color={ht.toolbarText || '#FFFFFF'} />
              </TouchableOpacity>
            );
          },
          headerTitle: () => (
            <Text
              numberOfLines={1}
              style={{
                color: ht.toolbarText,
                fontWeight: '800',
                fontSize: 16,
                maxWidth: width * 0.75,
              }}
            >
              {route.name === 'Home' ? (drawerHeaderTitle || headerTitleStr) : (drawerHeaderTitle || route.name)}
            </Text>
          ),
          headerRight: () => {
            if (drawerHeaderRight) {
              return drawerHeaderRight;
            }
            return (
              <View style={{ marginRight: 10, flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.85} onPress={() => router.push('/cart')}>
                  <Ionicons name="cart-outline" size={22} color={ht.toolbarText} />
                  {cartBadge && cartBadge !== '0' ? (
                    <View style={[styles.headerBadge, { backgroundColor: ht.badge }]}>
                      <Text style={styles.headerBadgeText}>{cartBadge.length > 2 ? '9+' : cartBadge}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
                <TouchableOpacity style={[styles.headerIconBtn, { marginLeft: 10 }]} activeOpacity={0.85}>
                  <Ionicons name="notifications-outline" size={22} color={ht.toolbarText} />
                  {notifyBadge && notifyBadge !== '0' ? (
                    <View style={[styles.headerBadge, { backgroundColor: ht.badge }]}>
                      <Text style={styles.headerBadgeText}>{notifyBadge.length > 2 ? '9+' : notifyBadge}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
                <Ionicons name="wallet-outline" size={22} color={ht.toolbarText} style={{ marginLeft: 10 }} />
              </View>
            );
          },
        })}
      >
        <Drawer.Screen
          name="Home"
          component={BottomTabsWrapper}
          options={{
            drawerIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
          }}
        />
        <Drawer.Screen
          name="My Subscriptions"
          options={{ drawerIcon: ({ color, size }) => <Ionicons name="refresh" size={size} color={color} /> }}
        >
          {({ navigation }) => (
            <MySubscriptionTabScreen
              setDrawerHeaderTitle={setDrawerHeaderTitle}
              setShowDrawerBackButton={setShowDrawerBackButton}
              setOnDrawerBackPress={setOnDrawerBackPress}
              setDrawerHeaderRight={setDrawerHeaderRight}
              onBack={() => navigation.navigate('Home')}
            />
          )}
        </Drawer.Screen>
        <Drawer.Screen name="Customize Your Subscription" options={{ drawerIcon: ({ color, size }) => <MaterialIcons name="event" size={size} color={color} /> }}>{() => <Placeholder title="Customize Your Subscription" />}</Drawer.Screen>
        <Drawer.Screen
          name="Cart"
          listeners={({ navigation }) => ({
            focus: () => {
              navigation.navigate('Home');
              router.push('/cart');
            },
          })}
          options={{ drawerIcon: ({ color, size }) => <Ionicons name="cart" size={size} color={color} /> }}
        >
          {() => <Placeholder title="Cart" />}
        </Drawer.Screen>
        <Drawer.Screen name="Weekly Menu" options={{ drawerIcon: ({ color, size }) => <MaterialIcons name="grid-on" size={size} color={color} /> }}>{() => <Placeholder title="Weekly Menu" />}</Drawer.Screen>
        <Drawer.Screen
          name="Order History"
          component={OrderHistoryScreen}
          options={{
            headerShown: false,
            drawerIcon: ({ color, size }) => <MaterialIcons name="restaurant" size={size} color={color} />,
          }}
        />
        <Drawer.Screen
          name="Favorite"
          listeners={({ navigation }) => ({
            focus: () => {
              navigation.navigate('Home');
              router.push({
                pathname: '/productList',
                params: {
                  categoryId: '-2',
                  productMainCategoryId: '0',
                  categoryName: 'Favorites',
                },
              });
            },
          })}
          options={{ drawerIcon: ({ color, size }) => <Ionicons name="heart-outline" size={size} color={color} /> }}
        >
          {() => <Placeholder title="Favorite" />}
        </Drawer.Screen>
        <Drawer.Screen name="Wallet" options={{ headerShown: false, drawerIcon: ({ color, size }) => <Ionicons name="wallet-outline" size={size} color={color} /> }}>{() => <WalletScreen />}</Drawer.Screen>
        <Drawer.Screen
          name="Profile"
          options={({ navigation }) => ({
            drawerIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
            title: 'Profile',
            headerLeft: ({ tintColor }) => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Home')}
                style={{ marginLeft: 12, padding: 6 }}
                activeOpacity={0.85}
              >
                <Ionicons name="arrow-back" size={24} color={tintColor} />
              </TouchableOpacity>
            ),
            headerRight: ({ tintColor }) => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Settings')}
                style={{ marginRight: 12, padding: 6 }}
                activeOpacity={0.85}
              >
                <Ionicons name="settings-outline" size={22} color={tintColor} />
              </TouchableOpacity>
            ),
          })}
        >
          {() => <ProfileScreen />}
        </Drawer.Screen>
        <Drawer.Screen
          name="Settings"
          component={SettingsScreen}
          options={{
            headerShown: false,
            drawerItemStyle: { display: 'none' },
            drawerLabel: () => null,
          }}
        />
        <Drawer.Screen
          name="DeleteAccount"
          component={DeleteAccountScreen}
          options={{
            headerShown: false,
            drawerItemStyle: { display: 'none' },
            drawerLabel: () => null,
          }}
        />
        <Drawer.Screen
          name="Recipe"
          options={{
            headerShown: false,
            drawerIcon: ({ color, size }) => <Ionicons name="play-circle-outline" size={size} color={color} />,
          }}
        >
          {(props) => <RecipeCategoryScreen {...props} storedTheme={configTheme} />}
        </Drawer.Screen>
        <Drawer.Screen
          name="Video Blog"
          options={{
            headerShown: false,
            drawerItemStyle: { display: 'none' },
            drawerLabel: () => null,
          }}
        >
          {(props) => <VideoBlogListScreen {...props} storedTheme={configTheme} />}
        </Drawer.Screen>
        <Drawer.Screen
          name="Recipe Player"
          options={{
            headerShown: false,
            drawerItemStyle: { display: 'none' },
            drawerLabel: () => null,
          }}
        >
          {(props) => <RecipeVideoPlayerScreen {...props} storedTheme={configTheme} />}
        </Drawer.Screen>
        <Drawer.Screen name="How To Use App" options={{ drawerIcon: ({ color, size }) => <Ionicons name="help-circle-outline" size={size} color={color} /> }}>{() => <Placeholder title="How To Use App" />}</Drawer.Screen>
        <Drawer.Screen name="Refer & Earn" options={{ drawerIcon: ({ color, size }) => <MaterialIcons name="people" size={size} color={color} /> }}>{() => <Placeholder title="Refer & Earn" />}</Drawer.Screen>
        <Drawer.Screen name="My Orders" options={{ drawerIcon: ({ color, size }) => <MaterialIcons name="assignment" size={size} color={color} /> }}>{() => <Placeholder title="My Orders" />}</Drawer.Screen>
        <Drawer.Screen name="My Deliveries" options={{ drawerIcon: ({ color, size }) => <MaterialCommunityIcons name="truck-delivery" size={size} color={color} /> }}>{() => <Placeholder title="My Deliveries" />}</Drawer.Screen>
        <Drawer.Screen name="Privacy Policy" options={{ drawerIcon: ({ color, size }) => <MaterialIcons name="description" size={size} color={color} /> }}>{() => <Placeholder title="Privacy Policy" />}</Drawer.Screen>
        <Drawer.Screen name="Contact Us" options={{ drawerIcon: ({ color, size }) => <Ionicons name="headset-outline" size={size} color={color} /> }}>{() => <Placeholder title="Contact Us" />}</Drawer.Screen>
      </Drawer.Navigator>
      </HomePageContext.Provider>
    </StoredAppThemeContext.Provider>
  );
}


const styles = StyleSheet.create({
  drawerHeader: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  drawerAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  drawerName: {
    fontSize: 18,
    fontWeight: '700',
  },
  drawerPhone: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '500',
  },
  drawerLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    marginVertical: 10,
    marginHorizontal: 16,
  },

  mainCategoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 20,
    marginTop: 10,
  },

  categoryPill: {
    width: '48%',
    marginBottom: 10,
    borderWidth: 1,
    borderRadius: 5,
    overflow: 'hidden',
    elevation: 2,
  },

  categoryImage: {
    width: '100%',
    height: 122,
  },

  categoryPillText: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 10,
    fontWeight: '400',
  },
  logoutLabel: {
    fontWeight: '600',
  },
  versionContainer: {
    padding: 20,
    alignItems: 'flex-end',
  },
  versionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  // Add new styles here
  searchBarContainer: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchText: {
    flex: 1,
  },
  headerIconBtn: {
    position: 'relative',
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  categoryPillScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  // categoryPill: {
  //   paddingHorizontal: 14,
  //   paddingVertical: 8,
  //   borderRadius: 20,
  //   borderWidth: 1,
  //   marginRight: 8,
  // },
  // categoryPillText: {
  //   fontSize: 13,
  //   fontWeight: '600',
  //   maxWidth: 120,
  // },
  flutterSection: {
    marginTop: 14,
    paddingBottom: 4,
  },
  flutterSectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  flutterSectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  viewAllLink: {
    fontSize: 14,
    fontWeight: '700',
  },
  categoryGridRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
  },
  categoryGridTile: {
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  categoryGridImage: {
    width: '100%',
    height: 62,
    backgroundColor: '#F0F0F0',
  },
  categoryGridLabel: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    minHeight: 34,
  },
  subCatChip: {
    width: 88,
    marginRight: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  subCatChipAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 8,
  },
  subCatChipImg: {
    width: '100%',
    height: '100%',
  },
  subCatChipLabel: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 13,
  },
  offerCard: {
    marginRight: 12,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    elevation: 2,
  },
  offerCarouselWrap: {
    alignItems: 'center',
  },
  offerCarouselCard: {
    marginRight: 0,
  },
  offerImage: {
    width: '100%',
    height: 140,
    backgroundColor: '#ECEFF1',
  },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  mrpText: {
    fontSize: 12,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  homeRoot: {
    flex: 1,
  },
  bannerCarouselOuter: {
    alignSelf: 'center',
    marginTop: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  homeSectionSurface: {
    marginHorizontal: 10,
    marginTop: 10,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  railSection: {
    paddingBottom: 14,
  },
  homeSectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.35,
    marginBottom: 10,
  },
  homeSectionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.15,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  homeSectionTitleSecondary: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
  },
  categoryRowContent: {
    paddingVertical: 2,
    paddingRight: 2,
  },
  categoryImagePlate: {
    padding: 6,
    borderRadius: 18,
    marginBottom: 6,
  },
  subCategoryItem: {
    alignItems: 'center',
    marginVertical: 6,
    paddingHorizontal: 2,
  },
  subCatAvatarRing: {
    width: 74,
    height: 74,
    borderRadius: 37,
    overflow: 'hidden',
    borderWidth: 2,
    marginBottom: 8,
    backgroundColor: '#F4F6F8',
  },
  subCatAvatar: {
    width: '100%',
    height: '100%',
  },
  subCategoryText: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 14,
    minHeight: 30,
    paddingHorizontal: 2,
  },
  viewMorePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 123, 255, 0.12)',
  },
  viewMorePillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sessionFab: {
    position: 'absolute',
    right: 16,
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  header: {
    padding: 16,
    backgroundColor: Colors.light.toolbarBackground, // Assuming a light theme for consistency
  },
  categoryItem: {
    alignItems: 'center',
    marginVertical: 4,
    marginHorizontal: 2,
  },
  // categoryImage: {
  //   width: 56,
  //   height: 56,
  //   borderRadius: 14,
  // },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 14,
    minHeight: 30,
    paddingHorizontal: 2,
  },
  featuredProductCard: {
    marginRight: 10,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  featuredProductImage: {
    width: '100%',
    height: 150,
  },
  featuredProductInfo: {
    padding: 8,
  },
  featuredProductName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  featuredProductDescription: {
    fontSize: 12,
  },
  newProductsSection: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 6,
  },
  productCard: {
    marginRight: 10,
    borderRadius: 5,
    overflow: 'hidden',
    elevation: 3,
    paddingBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  productImage: {
    width: '100%',
    height: 100,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  productInfo: {
    padding: 8,
  },
  productName: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  productDetails: {
    fontSize: 12,
  },
  productPrice: {
    fontSize: 14,
    marginTop: 5,
  },
  outOfStockOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  outOfStockText: {
    fontWeight: 'bold',
  },
  newLaunchProductsSection: {
    padding: 16,
  },
  newLaunchProductCard: {
    marginRight: 14,
    borderRadius: 5,
    overflow: 'hidden',
    elevation: 3,
    paddingBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  newLaunchProductImage: {
    width: '100%',
    height: 100,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  newLaunchProductInfo: {
    padding: 8,
  },
  newLaunchProductName: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  newLaunchProductDetails: {
    fontSize: 12,
  },
  newLaunchProductPrice: {
    fontSize: 14,
    marginTop: 5,
  },
  topSellingProductCard: {
    marginRight: 10,
    borderRadius: 5,
    overflow: 'hidden',
    elevation: 3,
    paddingBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  topSellingProductImage: {
    width: '100%',
    height: 100,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  topSellingProductInfo: {
    padding: 8,
  },
  topSellingProductName: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  topSellingProductDetails: {
    fontSize: 12,
  },
  topSellingProductPrice: {
    fontSize: 14,
    marginTop: 5,
  },
  viewMoreButton: {
    // Style for "View More
  },
  sliderItem: {
    height: 200,
    marginHorizontal: 16,
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 16,
  },
  sliderImage: {
    width: '100%',
    height: '100%',
  },
  sliderTextContainer: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 5,
    borderRadius: 5,
  },
  sliderTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sliderDescription: {
    color: '#fff',
    fontSize: 12,
  },
  categorySection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  bannerItem: {
    overflow: 'hidden',
    borderRadius: 12,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  paginationContainer: {
    paddingVertical: 4,
    marginTop: -16,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
  },
  paginationRow: {
    flexDirection: 'row',  // ✅ Horizontal dots
    justifyContent: 'center',
  },
  paginationDotActive: {
    width: 18,
  },
  paginationDotInactive: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  }

});
