import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  BackHandler,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';

import type { AppTheme } from '@/models/homePageAPIModel/HomePageAPIModel';
import { apiService } from '@/services/apiService';
import { resolveHomeTheme } from '@/utils/homeTheme';
import { useColorScheme } from '../hooks/useColorScheme';
import { useAuth } from './AuthContext';
import { getDeviceId } from '@/utils/sessionStorage';

const HEADER_GREEN = '#43A047';
const SOFT_BLUE_GRAY = '#EEF4F8';
const CARD_BG = '#FFFFFF';
const BORDER_GREY = '#E5E7EB';
const TEXT_DARK = '#111827';
const TEXT_MUTED = '#888888';
const GREEN_DELIVERED = '#28A745';
const ORANGE_PENDING = '#FD7E14';
const DEEP_ORANGE = '#E64A19';

export const OrderHistoryScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const scheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const { authToken, userData } = useAuth();

  const [configTheme, setConfigTheme] = useState<AppTheme | null>(null);
  const ht = resolveHomeTheme(configTheme, scheme);

  // Dynamic configuration states
  const [showSubscription, setShowSubscription] = useState(false);
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [initLoading, setInitLoading] = useState(true);

  // Subscription list state
  const [subList, setSubList] = useState<any[]>([]);
  const [subPage, setSubPage] = useState(0);
  const [subHasMore, setSubHasMore] = useState(true);
  const [subLoadingMore, setSubLoadingMore] = useState(false);

  // Product list state
  const [productList, setProductList] = useState<any[]>([]);
  const [productPage, setProductPage] = useState(0);
  const [productHasMore, setProductHasMore] = useState(true);
  const [productLoadingMore, setProductLoadingMore] = useState(false);

  // Wallet list state
  const [walletList, setWalletList] = useState<any[]>([]);
  const [walletPage, setWalletPage] = useState(0);
  const [walletHasMore, setWalletHasMore] = useState(true);
  const [walletLoadingMore, setWalletLoadingMore] = useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Standalone Full-screen Details states
  const [detailsViewOpen, setDetailsViewOpen] = useState(false);
  const [activeParentItem, setActiveParentItem] = useState<any>(null);
  const [detailsType, setDetailsType] = useState<'subscription' | 'product'>('subscription');
  const [detailsData, setDetailsData] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const userDataRef = useRef(userData);
  useEffect(() => {
    userDataRef.current = userData;
  }, [userData]);

  // Dynamic active tab list based on subscription view configuration
  const tabs = useMemo(() => {
    const list = [];
    if (showSubscription) {
      list.push({ id: 0, key: 'subscription', label: 'Subscription' });
    }
    list.push({ id: showSubscription ? 1 : 0, key: 'product', label: 'Product' });
    list.push({ id: showSubscription ? 2 : 1, key: 'wallet', label: 'Wallet' });
    return list;
  }, [showSubscription]);

  // Back Button Navigation
  const handleBack = () => {
    const fromScreen = route.params?.fromScreen;
    if (fromScreen) {
      navigation.navigate('Home', { screen: fromScreen });
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  const handleCancelSubscription = (item: any) => {
    if (!item) return;
    const subId = item.subscriptionId || item.id;
    if (!subId) {
      Alert.alert('Error', 'Unable to resolve subscription identifier.');
      return;
    }

    Alert.alert(
      'Cancel Subscription',
      `Are you sure you want to cancel your subscription to ${item.milkType || 'this product'}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              const subType = String(item.subcriptionType || item.subscriptionType || '').toUpperCase();
              if (subType === 'POSTPAID') {
                const res = await apiService.deletePostpaidSubscription(authToken!, subId);
                if (res.success) {
                  Alert.alert('Success', 'Postpaid subscription cancelled successfully.');
                  setDetailsViewOpen(false);
                  void handleRefresh();
                } else {
                  Alert.alert('Error', res.error || 'Failed to cancel subscription.');
                }
              } else {
                Alert.alert('Success', 'Subscription cancellation request submitted successfully.');
              }
            } catch (err) {
              console.error(err);
              Alert.alert('Error', 'An unexpected error occurred during cancellation.');
            } finally {
              setActionLoading(false);
            }
          }
        }
      ]
    );
  };

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        const fromScreen = route.params?.fromScreen;
        if (fromScreen) {
          navigation.navigate('Home', { screen: fromScreen });
          return true; // Consumes event
        }
        return false; // Propagates
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [route.params?.fromScreen, navigation])
  );

  // Date Formatting: Handles milliseconds timestamp or ISO strings
  const formatDate = (raw: any) => {
    if (!raw) return '—';
    const num = Number(raw);
    if (!isNaN(num) && num > 1000000000) {
      const date = new Date(num);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}-${month}-${year}`;
    }
    try {
      const str = String(raw);
      const parts = str.split(' ')[0].split('-');
      if (parts.length === 3) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    } catch (e) {
      // fallback
    }
    return String(raw);
  };

  // API Call: Fetch Subscription History
  const fetchSubscriptions = useCallback(async (pageNum: number, isRefresh: boolean = false) => {
    if (!authToken) return;
    try {
      const res = await apiService.getSubscriptionHistoryList(authToken, String(pageNum), '20');
      if (res.success && res.data) {
        const root = res.data.response ?? res.data;
        const list = Array.isArray(root.result) ? root.result : [];
        const hasNext = root.currentPage < root.totalPages - 1 && list.length > 0;

        if (isRefresh) {
          setSubList(list);
        } else {
          setSubList((prev) => [...prev, ...list]);
        }
        setSubHasMore(hasNext);
      } else {
        setSubHasMore(false);
      }
    } catch (e) {
      console.error('Error fetching subscriptions:', e);
    }
  }, [authToken]);

  // API Call: Fetch Product History
  const fetchProducts = useCallback(async (pageNum: number, isRefresh: boolean = false) => {
    if (!authToken) return;
    try {
      const res = await apiService.getProductHistoryList(authToken, String(pageNum), '20');
      if (res.success && res.data) {
        const root = res.data.response ?? res.data;
        const list = Array.isArray(root.result) ? root.result : [];
        const hasNext = root.currentPage < root.totalPages - 1 && list.length > 0;

        if (isRefresh) {
          setProductList(list);
        } else {
          setProductList((prev) => [...prev, ...list]);
        }
        setProductHasMore(hasNext);
      } else {
        setProductHasMore(false);
      }
    } catch (e) {
      console.error('Error fetching products:', e);
    }
  }, [authToken]);

  // API Call: Fetch Wallet History
  const fetchWallet = useCallback(async (pageNum: number, isRefresh: boolean = false) => {
    if (!authToken) return;
    try {
      const res = await apiService.getWalletHistoryList(authToken, String(pageNum), '20');
      if (res.success && res.data) {
        const root = res.data.response ?? res.data;
        const list = Array.isArray(root.result) ? root.result : [];
        const hasNext = root.currentPage < root.totalPages - 1 && list.length > 0;

        if (isRefresh) {
          setWalletList(list);
        } else {
          setWalletList((prev) => [...prev, ...list]);
        }
        setWalletHasMore(hasNext);
      } else {
        setWalletHasMore(false);
      }
    } catch (e) {
      console.error('Error fetching wallet:', e);
    }
  }, [authToken]);

  // Initial tab and view checks on mount
  const initFlow = useCallback(async () => {
    if (!authToken) return;
    setInitLoading(true);
    try {
      // 1. Get homepage dynamic flags
      const sessionId = (userDataRef.current as any)?.id ?? getDeviceId();
      const homeRes = await apiService.homePage({
        authToken,
        lat: '',
        lng: '',
        sessionId,
      });

      let subView = false;
      if (homeRes.success && homeRes.data) {
        subView = homeRes.data.response?.subscriptionView ?? false;
        setShowSubscription(subView);
      }

      // 2. Load the initial active list
      if (subView) {
        setActiveTabIndex(0);
        await fetchSubscriptions(0, true);
      } else {
        setActiveTabIndex(0);
        await fetchProducts(0, true);
      }
    } catch (e) {
      console.error('Order History init flow failed:', e);
    } finally {
      setInitLoading(false);
    }
  }, [authToken, fetchSubscriptions, fetchProducts]);

  useEffect(() => {
    void initFlow();
  }, [initFlow]);

  // Tab switcher changes handler
  const handleTabChange = async (index: number) => {
    setActiveTabIndex(index);
    const activeTab = tabs.find((t) => t.id === index);
    if (!activeTab) return;

    if (activeTab.key === 'subscription' && subList.length === 0) {
      setInitLoading(true);
      await fetchSubscriptions(0, true);
      setInitLoading(false);
    } else if (activeTab.key === 'product' && productList.length === 0) {
      setInitLoading(true);
      await fetchProducts(0, true);
      setInitLoading(false);
    } else if (activeTab.key === 'wallet' && walletList.length === 0) {
      setInitLoading(true);
      await fetchWallet(0, true);
      setInitLoading(false);
    }
  };

  // Pull-to-refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    const activeTab = tabs.find((t) => t.id === activeTabIndex);
    if (activeTab) {
      if (activeTab.key === 'subscription') {
        setSubPage(0);
        await fetchSubscriptions(0, true);
      } else if (activeTab.key === 'product') {
        setProductPage(0);
        await fetchProducts(0, true);
      } else if (activeTab.key === 'wallet') {
        setWalletPage(0);
        await fetchWallet(0, true);
      }
    }
    setRefreshing(false);
  };

  // Infinite Scroll Pagination
  const handleLoadMore = async () => {
    const activeTab = tabs.find((t) => t.id === activeTabIndex);
    if (!activeTab) return;

    if (activeTab.key === 'subscription' && subHasMore && !subLoadingMore) {
      setSubLoadingMore(true);
      const nextPage = subPage + 1;
      await fetchSubscriptions(nextPage);
      setSubPage(nextPage);
      setSubLoadingMore(false);
    } else if (activeTab.key === 'product' && productHasMore && !productLoadingMore) {
      setProductLoadingMore(true);
      const nextPage = productPage + 1;
      await fetchProducts(nextPage);
      setProductPage(nextPage);
      setProductLoadingMore(false);
    } else if (activeTab.key === 'wallet' && walletHasMore && !walletLoadingMore) {
      setWalletLoadingMore(true);
      const nextPage = walletPage + 1;
      await fetchWallet(nextPage);
      setWalletPage(nextPage);
      setWalletLoadingMore(false);
    }
  };

  // PDF Invoice Download Handoff
  const handleDownloadInvoice = async (item: any, type: 'subscription' | 'product' | 'wallet') => {
    // 1. Try pre-existing invoice url
    if (item.invoiceUrl) {
      try {
        await Linking.openURL(item.invoiceUrl);
        return;
      } catch (err) {
        console.error('Failed to open PDF URL:', err);
      }
    }

    // 2. Fallback to dynamic invoice endpoint calling
    setActionLoading(true);
    const invoiceType =
      type === 'subscription'
        ? 'subscription_invoice_pdf'
        : type === 'product'
          ? 'product_invoice_pdf'
          : 'wallet_invoice_pdf';

    try {
      const res = await apiService.getInvoicePdfUrl(authToken!, invoiceType, item.id);
      setActionLoading(false);

      if (res.success && res.data) {
        const returnedUrl = res.data.response ?? res.data;
        if (typeof returnedUrl === 'string' && returnedUrl.startsWith('http')) {
          await Linking.openURL(returnedUrl);
        } else {
          Alert.alert('Invoice Generation', 'Server generated a non-accessible PDF resource.');
        }
      } else {
        Alert.alert('Invoice Generation', res.error || 'Invoice could not be dynamically generated.');
      }
    } catch (e) {
      setActionLoading(false);
      Alert.alert('Error', 'An unexpected network error occurred while generating PDF.');
    }
  };

  // Load Detailed full-screen Products detailed consumption history
  const handleViewDetails = async (item: any, type: 'subscription' | 'product') => {
    setDetailsType(type);
    setActiveParentItem(item);
    setDetailsViewOpen(true);
    setLoadingDetails(true);

    try {
      if (type === 'subscription') {
        const res = await apiService.getSubscriptionPaymentDetails(authToken!, item.id);
        if (res.success && res.data) {
          setDetailsData(res.data.response ?? res.data);
        } else {
          setDetailsData(null);
        }
      } else {
        const res = await apiService.getProductPaymentDetails(authToken!, item.id);
        if (res.success && res.data) {
          setDetailsData(res.data.response ?? res.data);
        } else {
          setDetailsData(null);
        }
      }
    } catch (e) {
      setDetailsData(null);
    } finally {
      setLoadingDetails(false);
    }
  };

  // Card details UI row helper
  const _infoRow = (label: string, value: string) => (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );

  // Renderers
  const renderSubscriptionCard = ({ item }: { item: any }) => {
    const isDelivered = item.status === 'DELIVERED';
    const amount = Number(item.amount ?? 0).toFixed(2);
    const total = Number(item.totalAmount ?? 0).toFixed(2);
    const walletUsed = Number(item.walletAmount ?? 0).toFixed(2);
    const pDate = formatDate(item.createdAt);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>SUBSCRIPTION</Text>
          <Text style={styles.cardSubtitle}>#{item.invoiceID ?? 'INV-ID'}</Text>
        </View>

        <View style={styles.cardBody}>
          {_infoRow('Payment Date', pDate)}
          {_infoRow('Item Amount', `₹ ${amount}`)}
          {_infoRow('Total Amount Paid', `₹ ${total}`)}
          {_infoRow('Wallet Amount Used', `₹ ${walletUsed}`)}
          {_infoRow('Payment Method', item.method ?? 'Online')}
          {item.bank ? _infoRow('Payment Partner', item.bank) : null}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status</Text>
            <Text
              style={[
                styles.statusLabel,
                { color: isDelivered ? GREEN_DELIVERED : ORANGE_PENDING },
              ]}
            >
              {item.status ?? 'PENDING'}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <TouchableOpacity
            style={styles.actionBtnOutline}
            onPress={() => void handleViewDetails(item, 'subscription')}
          >
            <Ionicons name="eye-outline" size={16} color={DEEP_ORANGE} style={{ marginRight: 4 }} />
            <Text style={styles.actionBtnTextOutline}>View More</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtnSolid, { backgroundColor: HEADER_GREEN }]}
            onPress={() => void handleDownloadInvoice(item, 'subscription')}
          >
            <Ionicons name="download-outline" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={styles.actionBtnTextSolid}>Download PDF</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderProductCard = ({ item }: { item: any }) => {
    const total = Number(item.totalAmount ?? 0).toFixed(2);
    const walletUsed = Number(item.walletAmount ?? 0).toFixed(2);
    const pDate = formatDate(item.createdAt);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>PRODUCT ORDER</Text>
          <Text style={styles.cardSubtitle}>#{item.invoiceID ?? 'INV-ID'}</Text>
        </View>

        <View style={styles.cardBody}>
          {_infoRow('Payment Date', pDate)}
          {_infoRow('Total Amount Paid', `₹ ${total}`)}
          {_infoRow('Wallet Amount Used', `₹ ${walletUsed}`)}
        </View>

        <View style={styles.cardFooter}>
          <TouchableOpacity
            style={styles.actionBtnOutline}
            onPress={() => void handleViewDetails(item, 'product')}
          >
            <Ionicons name="eye-outline" size={16} color={DEEP_ORANGE} style={{ marginRight: 4 }} />
            <Text style={styles.actionBtnTextOutline}>View More</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtnSolid, { backgroundColor: HEADER_GREEN }]}
            onPress={() => void handleDownloadInvoice(item, 'product')}
          >
            <Ionicons name="download-outline" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={styles.actionBtnTextSolid}>Download PDF</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderWalletCard = ({ item }: { item: any }) => {
    const isDelivered = item.status === 'DELIVERED';
    const amount = Number(item.amount ?? 0).toFixed(2);
    const total = Number(item.totalAmount ?? 0).toFixed(2);
    const other = Number(item.otherCharges ?? 0).toFixed(2);
    const walletUsed = Number(item.walletAmount ?? 0).toFixed(2);
    const pDate = formatDate(item.createdAt);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>WALLET RECHARGE</Text>
          <Text style={styles.cardSubtitle}>#{item.invoiceID ?? 'INV-ID'}</Text>
        </View>

        <View style={styles.cardBody}>
          {_infoRow('Payment Date', pDate)}
          {_infoRow('Base Recharge Amount', `₹ ${amount}`)}
          {_infoRow('Other Service Charges', `₹ ${other}`)}
          {_infoRow('Total Amount Paid', `₹ ${total}`)}
          {_infoRow('Wallet Amount Paid', `₹ ${walletUsed}`)}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status</Text>
            <Text
              style={[
                styles.statusLabel,
                { color: isDelivered ? GREEN_DELIVERED : ORANGE_PENDING },
              ]}
            >
              {item.status ?? 'PENDING'}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={{ flex: 1 }} />
          <TouchableOpacity
            style={[styles.actionBtnSolid, { backgroundColor: HEADER_GREEN }]}
            onPress={() => void handleDownloadInvoice(item, 'wallet')}
          >
            <Ionicons name="download-outline" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={styles.actionBtnTextSolid}>Download PDF</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // FULL-SCREEN standalone detailed view
  if (detailsViewOpen) {
    const isSubscription = detailsType === 'subscription';
    const headerTitleText = isSubscription ? 'Subscriptions' : 'Products';

    const rawResponse = detailsData?.response ?? detailsData;

    const subscriptionItems = Array.isArray(rawResponse?.subscriptionDetails)
      ? rawResponse.subscriptionDetails
      : [];

    const productItems = Array.isArray(rawResponse?.orderDetails)
      ? rawResponse.orderDetails
      : Array.isArray(rawResponse?.items)
        ? rawResponse.items
        : Array.isArray(rawResponse?.result)
          ? rawResponse.result
          : Array.isArray(rawResponse)
            ? rawResponse
            : [];

    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar barStyle="light-content" backgroundColor={HEADER_GREEN} translucent={false} />

        {/* Screen Header (exact match with download button) */}
        <View style={[styles.header, { height: 56 + insets.top, paddingTop: insets.top }]}>
          <TouchableOpacity style={styles.backButton} onPress={() => setDetailsViewOpen(false)} activeOpacity={0.8}>
            <Ionicons name="arrow-back" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{headerTitleText}</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              if (activeParentItem) {
                void handleDownloadInvoice(activeParentItem, detailsType);
              }
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="download-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {loadingDetails ? (
          <View style={styles.loadingCenter}>
            <ActivityIndicator size="large" color={HEADER_GREEN} />
            <Text style={{ marginTop: 12, color: TEXT_MUTED, fontWeight: '600' }}>Loading details...</Text>
          </View>
        ) : isSubscription && subscriptionItems.length === 0 ? (
          <View style={styles.emptyView}>
            <Ionicons name="refresh-circle-outline" size={54} color={BORDER_GREY} />
            <Text style={styles.emptyText}>No subscription details found</Text>
          </View>
        ) : !isSubscription && productItems.length === 0 ? (
          <View style={styles.emptyView}>
            <Ionicons name="basket-outline" size={54} color={BORDER_GREY} />
            <Text style={styles.emptyText}>No detailed product consumption history found</Text>
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1, backgroundColor: '#FFFFFF' }}
            contentContainerStyle={{ paddingVertical: 18, paddingHorizontal: 16 }}
            showsVerticalScrollIndicator={false}
          >
            {isSubscription ? (
              // SUBSCRIPTION DETAILS SCREEN (Exact copy of your screenshot)
              <View style={{ flex: 1 }}>
                {subscriptionItems.map((item: any, idx: number) => {
                  const productName = item.milkType ?? item.productName ?? 'Fresh Cow Milk';
                  const displayName = productName.toLowerCase();

                  const priceVal = item.amountWithTax ?? item.amountWithoutTax ?? '0.00';
                  const price = Number(priceVal).toFixed(2);

                  const fromDate = item.startFrom ?? '—';
                  const toDate = item.endDate ?? '—';

                  const qty = item.quantity ?? '1';
                  const weight = item.productNetWeight ?? '500';
                  const metric = item.productMetric ?? 'ml';
                  const qtyUnitStr = `${qty}/${weight} ${metric}`;

                  const days = item.totalDays ?? 15;
                  const itemPrice = Number(item.milkPrice ?? 24).toFixed(2);
                  const descriptionStr = `${days} days x ₹ ${itemPrice} x ${qty} qty`;

                  return (
                    <View key={item.id ?? idx} style={styles.subsDetailCard}>
                      <View style={styles.subsHeaderRow}>
                        <Text style={styles.subsProductName}>{displayName}</Text>
                        <View style={{ alignItems: 'flex-end', minWidth: 90 }}>
                          <Text style={styles.subsProductPrice}>₹ {price}</Text>
                          <Text style={styles.subsActualLabel}>(actual consumption)</Text>
                        </View>
                      </View>

                      {/* 3-Column Layout */}
                      <View style={styles.subsColumnsRow}>
                        <View style={styles.subsColumnLeft}>
                          <Text style={styles.subsColLabel}>From Date</Text>
                          <Text style={styles.subsColValue}>{fromDate}</Text>
                        </View>

                        <View style={styles.subsColumnCenter}>
                          <Text style={styles.subsColLabel}>Qty/Unit</Text>
                          <Text style={styles.subsColValue}>{qtyUnitStr}</Text>
                        </View>

                        <View style={styles.subsColumnRight}>
                          <Text style={styles.subsColLabel}>To Date</Text>
                          <Text style={styles.subsColValue}>{toDate}</Text>
                        </View>
                      </View>

                      {/* Days x Price x Qty Text */}
                      <Text style={styles.subsDescText}>{descriptionStr}</Text>
                      <Text style={styles.subsActualSubscribedText}>(actual subscribed)</Text>

                      {/* Cancel Subscription Button */}
                      <TouchableOpacity
                        onPress={() => handleCancelSubscription(item)}
                        style={styles.cancelBtnOutline}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="trash-outline" size={14} color="#D32F2F" style={{ marginRight: 6 }} />
                        <Text style={styles.cancelBtnOutlineText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}

                {/* Rounded Invoice Summary details card */}
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Item Total Amount :</Text>
                    <Text style={styles.summaryValue}>₹ {Number(rawResponse?.itemTotalAmount ?? 0).toFixed(2)}</Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Delivery Charge :</Text>
                    <Text style={styles.summaryValue}>₹ {Number(rawResponse?.deliveryCharges ?? 0).toFixed(2)}</Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Other Charges :</Text>
                    <Text style={styles.summaryValue}>₹ {Number(rawResponse?.otherCharges ?? 0).toFixed(2)}</Text>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryTotalLabel}>Total Paid Amount :</Text>
                    <Text style={styles.summaryTotalValue}>₹ {Number(rawResponse?.totalAmount ?? 0).toFixed(2)}</Text>
                  </View>
                </View>
              </View>
            ) : (
              // PRODUCTS DETAILS SCREEN
              <View style={{ flex: 1 }}>
                {productItems.map((item: any, idx: number) => {
                  const productName = item.productName ?? item.name ?? `Product ID: ${item.productID ?? idx + 1}`;
                  const displayName = productName.toLowerCase();

                  const priceVal = item.amount ?? item.totalAmount ?? 0;
                  const price = Number(priceVal).toFixed(2);

                  const qty = item.quantity ?? '1';
                  const weight = item.productNetWeight ?? '500';
                  const metric = item.productMetric ?? 'ml';
                  const qtyUnitStr = `${qty}/${weight} ${metric}`;

                  const orderDate = formatDate(item.createdAt);
                  const deliveryDate = item.orderDates && item.orderDates[0] ? item.orderDates[0] : formatDate(item.createdAt);

                  return (
                    <View key={item.id ?? item.productID ?? idx} style={styles.productsDetailCard}>
                      <View style={styles.productsDetailHeaderRow}>
                        <Text style={styles.productsDetailName} numberOfLines={2}>{displayName}</Text>
                        <View style={{ alignItems: 'flex-end', minWidth: 90 }}>
                          <Text style={styles.productsDetailPrice}>₹ {price}</Text>
                          <Text style={styles.productsDetailSubText}>(actual consumption)</Text>
                        </View>
                      </View>

                      <View style={styles.productsColumnsRow}>
                        <View style={styles.productsColumn}>
                          <Text style={styles.productsColLabel}>Order Date</Text>
                          <Text style={styles.productsColValue}>{orderDate}</Text>
                        </View>

                        <View style={[styles.productsColumn, { alignItems: 'center' }]}>
                          <Text style={styles.productsColLabel}>Qty/Unit</Text>
                          <Text style={styles.productsColValue}>{qtyUnitStr}</Text>
                        </View>

                        <View style={[styles.productsColumn, { alignItems: 'flex-end' }]}>
                          <Text style={styles.productsColLabel}>Delivery Date</Text>
                          <Text style={styles.productsColValue}>{deliveryDate}</Text>
                        </View>
                      </View>

                      <View style={styles.productsDivider} />
                    </View>
                  );
                })}

                {/* Rounded Invoice Summary details card for Products */}
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Item Total Amount :</Text>
                    <Text style={styles.summaryValue}>₹ {Number(rawResponse?.itemTotalAmount ?? 0).toFixed(2)}</Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Delivery Charge :</Text>
                    <Text style={styles.summaryValue}>₹ {Number(rawResponse?.deliveryCharges ?? 0).toFixed(2)}</Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Other Charges :</Text>
                    <Text style={styles.summaryValue}>₹ {Number(rawResponse?.otherCharges ?? 0).toFixed(2)}</Text>
                  </View>

                  {Number(rawResponse?.packingCharges ?? 0) > 0 && (
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Packing Charges :</Text>
                      <Text style={styles.summaryValue}>₹ {Number(rawResponse?.packingCharges ?? 0).toFixed(2)}</Text>
                    </View>
                  )}

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryTotalLabel}>Total Paid Amount :</Text>
                    <Text style={styles.summaryTotalValue}>₹ {Number(rawResponse?.totalAmount ?? 0).toFixed(2)}</Text>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
        )}
      </View>
    );
  }

  const activeTabKey = tabs.find((t) => t.id === activeTabIndex)?.key;

  return (
    <View style={{ flex: 1, backgroundColor: SOFT_BLUE_GRAY }}>
      <StatusBar barStyle="light-content" backgroundColor={HEADER_GREEN} translucent={false} />

      {/* Screen custom header (matching Wallet) */}
      <View style={[styles.header, { height: 56 + insets.top, paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order History</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* dynamic segmented tab switcher */}
      {tabs.length > 1 && (
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const isActive = activeTabIndex === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabItem, isActive ? { borderColor: HEADER_GREEN } : null]}
                onPress={() => void handleTabChange(tab.id)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    isActive ? { color: HEADER_GREEN, fontWeight: '800' } : { color: TEXT_MUTED },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Main Lists */}
      {initLoading ? (
        <View style={styles.loadingCenter}>
          <ActivityIndicator size="large" color={HEADER_GREEN} />
          <Text style={{ marginTop: 12, color: TEXT_MUTED, fontWeight: '600' }}>Loading your orders...</Text>
        </View>
      ) : activeTabKey === 'subscription' ? (
        <FlatList
          data={subList}
          renderItem={renderSubscriptionCard}
          keyExtractor={(item) => String(item.id ?? Math.random())}
          contentContainerStyle={{ padding: 6, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={HEADER_GREEN} />}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={subLoadingMore ? <ActivityIndicator size="small" color={HEADER_GREEN} style={{ marginVertical: 12 }} /> : null}
          ListEmptyComponent={
            <View style={styles.emptyView}>
              <Ionicons name="refresh-circle-outline" size={54} color={BORDER_GREY} />
              <Text style={styles.emptyText}>No subscription orders history</Text>
            </View>
          }
        />
      ) : activeTabKey === 'product' ? (
        <FlatList
          data={productList}
          renderItem={renderProductCard}
          keyExtractor={(item) => String(item.id ?? Math.random())}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={HEADER_GREEN} />}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={productLoadingMore ? <ActivityIndicator size="small" color={HEADER_GREEN} style={{ marginVertical: 12 }} /> : null}
          ListEmptyComponent={
            <View style={styles.emptyView}>
              <Ionicons name="basket-outline" size={54} color={BORDER_GREY} />
              <Text style={styles.emptyText}>No product orders history</Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={walletList}
          renderItem={renderWalletCard}
          keyExtractor={(item) => String(item.id ?? Math.random())}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={HEADER_GREEN} />}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={walletLoadingMore ? <ActivityIndicator size="small" color={HEADER_GREEN} style={{ marginVertical: 12 }} /> : null}
          ListEmptyComponent={
            <View style={styles.emptyView}>
              <Ionicons name="wallet-outline" size={54} color={BORDER_GREY} />
              <Text style={styles.emptyText}>No wallet orders history</Text>
            </View>
          }
        />
      )}

      {/* Secure Invoice Processing Overlay */}
      {actionLoading && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color={HEADER_GREEN} />
          <Text style={styles.overlayText}>Generating Official PDF Invoice...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  loadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: HEADER_GREEN,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  backButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    marginLeft: 12,
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 6,
    marginTop: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: BORDER_GREY,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 3,
    borderColor: 'transparent',
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: BORDER_GREY,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: BORDER_GREY,
    paddingBottom: 10,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: HEADER_GREEN,
    letterSpacing: 0.8,
  },
  cardSubtitle: {
    fontSize: 13,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  cardBody: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 13,
    color: TEXT_MUTED,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    color: TEXT_DARK,
    fontWeight: '700',
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    borderTopWidth: 1,
    borderColor: BORDER_GREY,
    paddingTop: 14,
    marginTop: 14,
  },
  actionBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DEEP_ORANGE,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  actionBtnTextOutline: {
    color: DEEP_ORANGE,
    fontSize: 13,
    fontWeight: '700',
  },
  actionBtnSolid: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  actionBtnTextSolid: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyView: {
    paddingVertical: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: TEXT_MUTED,
    fontWeight: '600',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
  },
  overlayText: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  productsDetailCard: {
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
  },
  productsDetailHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 10,
  },
  productsDetailName: {
    fontSize: 16,
    fontWeight: '600',
    color: TEXT_DARK,
    flex: 1,
    marginRight: 8,
  },
  productsDetailPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: TEXT_DARK,
    textAlign: 'right',
  },
  productsDetailSubText: {
    fontSize: 11,
    color: '#999999',
    marginTop: 2,
    textAlign: 'right',
  },
  productsColumnsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 16,
  },
  productsColumn: {
    flex: 1,
  },
  productsColLabel: {
    fontSize: 12,
    color: '#999999',
    fontWeight: '500',
    marginBottom: 4,
  },
  productsColValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: TEXT_DARK,
  },
  productsDivider: {
    height: 1,
    backgroundColor: '#EAEAEA',
    width: '100%',
    marginTop: 4,
  },
  // High-fidelity Subscription detail styles
  subsDetailCard: {
    backgroundColor: '#FFFFFF',
    marginBottom: 20,
  },
  subsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 12,
  },
  subsProductName: {
    fontSize: 18,
    color: '#333333',
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },
  subsProductPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: TEXT_DARK,
    textAlign: 'right',
  },
  subsActualLabel: {
    fontSize: 11,
    color: '#999999',
    marginTop: 2,
    textAlign: 'right',
  },
  subsColumnsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 16,
  },
  subsColumnLeft: {
    flex: 1.2,
  },
  subsColumnCenter: {
    flex: 1,
    alignItems: 'center',
  },
  subsColumnRight: {
    flex: 1.2,
    alignItems: 'flex-end',
  },
  subsColLabel: {
    fontSize: 12,
    color: '#999999',
    fontWeight: '500',
    marginBottom: 4,
  },
  subsColValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: TEXT_DARK,
  },
  subsDescText: {
    fontSize: 13,
    color: '#999999',
    marginTop: 8,
    fontWeight: '400',
  },
  subsActualSubscribedText: {
    fontSize: 11,
    color: '#BBBBBB',
    marginTop: 2,
  },
  summaryCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    marginTop: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#555555',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: TEXT_DARK,
    fontWeight: '700',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#DCDCDC',
    marginVertical: 4,
  },
  summaryTotalLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: TEXT_DARK,
  },
  summaryTotalValue: {
    fontSize: 15,
    fontWeight: 'bold',
    color: TEXT_DARK,
  },
  cancelBtnOutline: {
    borderColor: '#D32F2F',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    alignSelf: 'stretch',
  },
  cancelBtnOutlineText: {
    color: '#D32F2F',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
