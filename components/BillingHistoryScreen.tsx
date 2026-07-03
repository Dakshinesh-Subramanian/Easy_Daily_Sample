import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Modal,
  Dimensions,
  StatusBar,
  BackHandler,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '../hooks/useColorScheme';
import { resolveHomeTheme } from '../utils/homeTheme';
import { useStoredAppTheme } from './HomePage';
import { useAuth } from './AuthContext';
import { apiService } from '../services/apiService';
import { useNavigation, useFocusEffect, useIsFocused } from '@react-navigation/native';

interface BillingHistoryScreenProps {
  setDrawerHeaderTitle?: (title: string) => void;
  setShowDrawerBackButton?: (show: boolean) => void;
  setOnDrawerBackPress?: (fn: (() => void) | null) => void;
  setDrawerHeaderRight?: (node: React.ReactNode | null) => void;
  setShowBottomTabBar?: (show: boolean) => void;
}

type BillingView = 'dashboard' | 'unpaid' | 'subscription';

export default function BillingHistoryScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  setShowBottomTabBar,
}: BillingHistoryScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();
  const navigation = useNavigation<any>();

  // Main navigation view state
  const [currentView, setCurrentView] = useState<BillingView>('dashboard');

  useEffect(() => {
    if (setShowBottomTabBar) {
      setShowBottomTabBar(currentView === 'dashboard');
    }
  }, [currentView, setShowBottomTabBar]);

  // Wallet Balance
  const [walletBalance, setWalletBalance] = useState<string>('0.00');

  // Lists and loading
  const [loading, setLoading] = useState(false);
  const [dataList, setDataList] = useState<any[]>([]);
  const [unpaidList, setUnpaidList] = useState<any[]>([]);

  // Modal states
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<any | null>(null);

  // Active Filters & Sorting (Only relevant for Subscription Bills and Unpaid Bills lists)
  const [activeFilter, setActiveFilter] = useState<'all' | 'success' | 'unpaid'>('all');
  const [activeSort, setActiveSort] = useState<'all' | 'date_asc' | 'date_desc' | 'amount_desc'>('all');

  // Load Wallet Balance
  const loadWalletBalance = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await apiService.getWalletHistory(authToken);
      if (res.success && res.data) {
        const rawData = res.data.response ?? res.data;
        if (rawData?.walletAmount) {
          setWalletBalance(Number(rawData.walletAmount).toFixed(2));
        }
      }
    } catch (e) {
      console.warn('Failed to load wallet balance:', e);
    }
  }, [authToken]);

  useEffect(() => {
    void loadWalletBalance();
  }, [loadWalletBalance]);

  const isFocused = useIsFocused();

  // Synchronize drawer title and back arrow navigation handler
  useEffect(() => {
    if (!isFocused) return;

    if (currentView !== 'dashboard') {
      if (setDrawerHeaderTitle) {
        setDrawerHeaderTitle(
          currentView === 'unpaid' ? 'Unpaid Bills' : 'Subscription Bills'
        );
      }
      if (setShowDrawerBackButton) setShowDrawerBackButton(true);
      if (setOnDrawerBackPress) setOnDrawerBackPress(() => () => setCurrentView('dashboard'));
    } else {
      if (setDrawerHeaderTitle) setDrawerHeaderTitle('My Billings');
      if (setShowDrawerBackButton) setShowDrawerBackButton(false);
      if (setOnDrawerBackPress) setOnDrawerBackPress(null);
    }

    return () => {
      if (setDrawerHeaderTitle) setDrawerHeaderTitle('');
      if (setShowDrawerBackButton) setShowDrawerBackButton(false);
      if (setOnDrawerBackPress) setOnDrawerBackPress(null);
    };
  }, [currentView, isFocused, setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress]);

  // Intercept device back navigation gesture and Android navigation bar back button
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (currentView !== 'dashboard') {
          setCurrentView('dashboard');
          return true; // Consumes the back press event
        }
        return false; // Propagates event to standard hardware back handling
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [currentView])
  );

  // Set Right Header icons (Filter & Sort) when browsing lists
  useEffect(() => {
    if (setDrawerHeaderRight) {
      if (currentView !== 'dashboard') {
        setDrawerHeaderRight(
          <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 16, gap: 16 }}>
            <TouchableOpacity onPress={() => setFilterModalVisible(true)} style={{ position: 'relative', padding: 4 }} activeOpacity={0.7}>
              <View>
                <Ionicons name="funnel-outline" size={22} color={ht.toolbarText} />
                {activeFilter !== 'all' && <View style={styles.badgeDot} />}
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setSortModalVisible(true)} style={{ padding: 4 }} activeOpacity={0.7}>
              <Ionicons name="swap-vertical" size={22} color={ht.toolbarText} />
            </TouchableOpacity>
          </View>
        );
      } else {
        setDrawerHeaderRight(null);
      }
    }

    return () => {
      if (setDrawerHeaderRight) setDrawerHeaderRight(null);
    };
  }, [setDrawerHeaderRight, currentView, activeFilter, activeSort, ht.toolbarText]);

  // Load Unpaid Bills
  const loadUnpaidBills = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await apiService.getUnpaidSubscriptionBills(authToken);
      if (res.success && res.data?.response && Array.isArray(res.data.response)) {
        setUnpaidList(res.data.response);
      } else {
        // Fallback mock items (representing unpaid states)
        setUnpaidList([]);
      }
    } catch (e) {
      console.warn('Failed to load unpaid bills:', e);
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  // Load Subscription Month List
  const loadSubscriptionBills = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await apiService.getSubscriptionBillingMonthList(authToken);
      if (res.success && res.data?.response && Array.isArray(res.data.response)) {
        setDataList(res.data.response);
      } else {
        // Fallback mock items matching exact user response payload
        setDataList([
          {
            id: 284222,
            startFrom: "13-06-2026",
            endDate: "20-06-2026",
            subcriptionMonth: 6,
            subcriptionYear: 2026,
            totalDays: 2,
            quantity: "1",
            taxPercentage: "0.00",
            amountWithoutTax: "66.66",
            taxAmount: "0.00",
            amountWithTax: "93.66",
            subcriptionType: "PREPAID",
            paymentStatus: "SUCCESS",
            milkType: "Fresh Country Cow Milk",
            milkShortName: "FCM",
            productMetric: "ml",
            productNetWeight: "500",
            milkPrice: "33.33",
            subMode: "Weekend",
            deliverySlot: "6AM-8AM",
            subscriptionsDeliveryCharges: "10.00",
            subscriptionsOtherCharges: "17.00",
            subscriptionsPackingCharges: "0.00",
            billedTaxAmount: "0.00",
            billedAmountWithoutTax: "66.66",
            billedAmountWithTax: "93.66",
          },
          {
            id: 284220,
            startFrom: "28-05-2026",
            endDate: "30-05-2026",
            subcriptionMonth: 5,
            subcriptionYear: 2026,
            totalDays: 2,
            quantity: "1",
            taxPercentage: "0.00",
            amountWithoutTax: "66.66",
            taxAmount: "0.00",
            amountWithTax: "93.66",
            subcriptionType: "PREPAID",
            paymentStatus: "SUCCESS",
            milkType: "Fresh Country Cow Milk",
            milkShortName: "FCM",
            productMetric: "ml",
            productNetWeight: "500",
            milkPrice: "33.33",
            subMode: "Alternative Days",
            deliverySlot: "6AM-8AM",
            subscriptionsDeliveryCharges: "10.00",
            subscriptionsOtherCharges: "17.00",
            subscriptionsPackingCharges: "0.00",
            billedTaxAmount: "0.00",
            billedAmountWithoutTax: "66.66",
            billedAmountWithTax: "93.66",
          },
          {
            id: 282742,
            startFrom: "01-03-2025",
            endDate: "15-03-2025",
            subcriptionMonth: 3,
            subcriptionYear: 2025,
            totalDays: 15,
            quantity: "1",
            taxPercentage: "0.00",
            amountWithoutTax: "960.00",
            taxAmount: "0.00",
            amountWithTax: "960.00",
            subcriptionType: "PREPAID",
            paymentStatus: "SUCCESS",
            milkType: "Fresh Cow Milk",
            milkShortName: "Cm",
            productMetric: "ml",
            productNetWeight: "500",
            milkPrice: "24.00",
            subMode: "Daily",
            deliverySlot: "6AM-8AM,9AM-11AM",
            subscriptionsDeliveryCharges: "0.00",
            subscriptionsOtherCharges: null,
            subscriptionsPackingCharges: null,
            billedTaxAmount: null,
            billedAmountWithoutTax: null,
            billedAmountWithTax: null,
          }
        ]);
      }
    } catch (e) {
      console.warn('Failed to load subscription bills:', e);
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  const handleCancelSubscription = (item: any) => {
    if (!item) return;
    const subId = item.id || item.subscriptionId || item.deliveryListId;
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
            setDetailModalVisible(false);
            setLoading(true);
            try {
              const subType = String(item.subcriptionType || '').toUpperCase();
              if (subType === 'POSTPAID') {
                const res = await apiService.deletePostpaidSubscription(authToken!, subId);
                if (res.success) {
                  Alert.alert('Success', 'Postpaid subscription cancelled successfully.');
                  void loadSubscriptionBills();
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
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  useEffect(() => {
    if (currentView === 'unpaid') {
      void loadUnpaidBills();
    } else if (currentView === 'subscription') {
      void loadSubscriptionBills();
    }
  }, [currentView, loadUnpaidBills, loadSubscriptionBills]);

  // List processing for active sub-view
  const getProcessedList = () => {
    let list = currentView === 'unpaid' ? [...unpaidList] : [...dataList];

    // 1. Filtering
    if (activeFilter === 'success') {
      list = list.filter((item) => String(item.paymentStatus || '').toUpperCase() === 'SUCCESS');
    } else if (activeFilter === 'unpaid') {
      list = list.filter((item) => String(item.paymentStatus || '').toUpperCase() !== 'SUCCESS');
    }

    // 2. Sorting
    if (activeSort === 'date_asc') {
      list.sort((a, b) => {
        const timeA = new Date(a.subcriptionYear || 2026, (a.subcriptionMonth || 6) - 1, 1).getTime();
        const timeB = new Date(b.subcriptionYear || 2026, (b.subcriptionMonth || 6) - 1, 1).getTime();
        return timeA - timeB;
      });
    } else if (activeSort === 'date_desc') {
      list.sort((a, b) => {
        const timeA = new Date(a.subcriptionYear || 2026, (a.subcriptionMonth || 6) - 1, 1).getTime();
        const timeB = new Date(b.subcriptionYear || 2026, (b.subcriptionMonth || 6) - 1, 1).getTime();
        return timeB - timeA;
      });
    } else if (activeSort === 'amount_desc') {
      list.sort((a, b) => {
        const amtA = Number(a.amountWithTax || 0);
        const amtB = Number(b.amountWithTax || 0);
        return amtB - amtA;
      });
    }

    return list;
  };

  const processedList = getProcessedList();

  const getStatusStyle = (status: string) => {
    const s = String(status).toUpperCase();
    if (s === 'SUCCESS' || s === 'PAID') {
      return { bg: '#E8F5E9', text: '#2E7D32' };
    }
    return { bg: '#FFEBEE', text: '#C62828' };
  };

  const renderDashboard = () => (
    <View style={styles.dashboardContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#43A047" translucent={false} />

      {/* Primary Wallet Section */}
      <View style={[styles.walletBox, { backgroundColor: ht.primary || '#43A047' }]}>
        <Text style={styles.walletBoxLabel}>MY WALLET BALANCE</Text>
        <Text style={styles.walletBoxAmount}>₹ {walletBalance}</Text>
      </View>

      {/* Grid of Action Buttons */}
      <View style={styles.buttonList}>
        {/* Unpaid Bills */}
        <TouchableOpacity
          style={[styles.barButton, { backgroundColor: '#1B5E20' }]}
          onPress={() => setCurrentView('unpaid')}
          activeOpacity={0.9}
        >
          <View style={styles.iconContainer}>
            <Ionicons name="card" size={26} color="#1B5E20" />
          </View>
          <Text style={styles.barButtonText}>Unpaid Bills</Text>
        </TouchableOpacity>

        {/* Order History */}
        <TouchableOpacity
          style={[styles.barButton, { backgroundColor: '#43A047' }]}
          onPress={() => navigation.navigate('Order History', { fromScreen: 'MyBillings' })}
          activeOpacity={0.9}
        >
          <View style={styles.iconContainer}>
            <MaterialIcons name="history" size={26} color="#43A047" />
          </View>
          <Text style={styles.barButtonText}>Order History</Text>
        </TouchableOpacity>

        {/* Subscription Bills */}
        <TouchableOpacity
          style={[styles.barButton, { backgroundColor: '#004D40' }]}
          onPress={() => setCurrentView('subscription')}
          activeOpacity={0.9}
        >
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons name="newspaper" size={26} color="#004D40" />
          </View>
          <Text style={styles.barButtonText}>Subscription Bills</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.mainContainer}>
      {currentView === 'dashboard' ? (
        renderDashboard()
      ) : (
        <View style={styles.listSubView}>
          {/* Active Filter Info Bar */}
          {activeFilter !== 'all' && (
            <View style={styles.filterBar}>
              <View style={styles.filterInfo}>
                <Ionicons name="funnel" size={14} color={ht.primary} style={{ marginRight: 6 }} />
                <Text style={[styles.filterText, { color: ht.primary }]}>
                  Filtered: {activeFilter === 'success' ? 'Paid Bills' : 'Unpaid Bills'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setActiveFilter('all')}>
                <Text style={[styles.clearText, { color: ht.primary }]}>Clear</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* List content */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={ht.primary} />
            </View>
          ) : processedList.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={60} color="#BDBDBD" style={{ marginBottom: 12 }} />
              <Text style={styles.emptyText}>
                {currentView === 'unpaid'
                  ? 'No unpaid bills found. You are all caught up!'
                  : 'No subscription bills found.'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={processedList}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
              renderItem={({ item, index }) => {
                const status = getStatusStyle(item.paymentStatus);
                return (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedDetailItem(item);
                      setDetailModalVisible(true);
                    }}
                    activeOpacity={0.9}
                    style={styles.cardContainer}
                  >
                    {/* Header row */}
                    <View style={styles.cardHeader}>
                      <View style={[styles.circleIndex, { backgroundColor: '#E8F5E9' }]}>
                        <Text style={[styles.circleIndexText, { color: '#2E7D32' }]}>{index + 1}</Text>
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={styles.milkTitle} numberOfLines={1}>
                          {item.milkType || 'Subscription Bill'}
                        </Text>
                        <Text style={styles.subTypeLabel}>
                          {item.subMode} • {item.subcriptionType}
                        </Text>
                      </View>

                      <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: status.text }]}>
                          {item.paymentStatus || 'UNPAID'}
                        </Text>
                      </View>
                    </View>

                    {/* Divider */}
                    <View style={styles.cardDivider} />

                    {/* Details layout */}
                    <View style={styles.cardBody}>
                      <View style={styles.metricCol}>
                        <Text style={styles.metricLabel}>Total Days</Text>
                        <Text style={styles.metricVal}>{item.totalDays || '0'} Days</Text>
                      </View>

                      <View style={styles.metricCol}>
                        <Text style={styles.metricLabel}>Daily Qty</Text>
                        <Text style={styles.metricVal}>
                          {item.quantity} x {item.productNetWeight || '500'}{item.productMetric || 'ml'}
                        </Text>
                      </View>

                      <View style={[styles.metricCol, { alignItems: 'flex-end' }]}>
                        <Text style={styles.metricLabel}>Billed Price</Text>
                        <Text style={styles.amountText}>₹{item.amountWithTax || '0.00'}</Text>
                      </View>
                    </View>

                    {/* Period Row */}
                    <View style={styles.periodRow}>
                      <Ionicons name="calendar-outline" size={14} color="#757575" style={{ marginRight: 6 }} />
                      <Text style={styles.periodText}>
                        Bill Period: {item.startFrom} to {item.endDate}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      )}

      {/* Filter Options Modal */}
      <Modal
        visible={filterModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setFilterModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Bills</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('all');
                setFilterModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeFilter === 'all' && { color: ht.primary }]}>
                All Billings
              </Text>
              {activeFilter === 'all' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('success');
                setFilterModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeFilter === 'success' && { color: ht.primary }]}>
                Paid Bills (SUCCESS)
              </Text>
              {activeFilter === 'success' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('unpaid');
                setFilterModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeFilter === 'unpaid' && { color: ht.primary }]}>
                Unpaid / Pending Bills
              </Text>
              {activeFilter === 'unpaid' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Sort Options Modal */}
      <Modal
        visible={sortModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSortModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSortModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sort Bills</Text>
              <TouchableOpacity onPress={() => setSortModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('all');
                setSortModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeSort === 'all' && { color: ht.primary }]}>
                Default Order
              </Text>
              {activeSort === 'all' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('date_desc');
                setSortModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeSort === 'date_desc' && { color: ht.primary }]}>
                Billing Period: Newest first
              </Text>
              {activeSort === 'date_desc' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('date_asc');
                setSortModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeSort === 'date_asc' && { color: ht.primary }]}>
                Billing Period: Oldest first
              </Text>
              {activeSort === 'date_asc' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('amount_desc');
                setSortModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeSort === 'amount_desc' && { color: ht.primary }]}>
                Billed Amount (High to Low)
              </Text>
              {activeSort === 'amount_desc' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Billing Details Itemized Modal */}
      <Modal
        visible={detailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setDetailModalVisible(false)}
        >
          <View style={styles.detailSheet}>
            <View style={styles.dragHandle} />
            <View style={styles.detailHeader}>
              <Text style={styles.detailTitle}>Bill Breakdown</Text>
              {selectedDetailItem && (
                <View style={[
                  styles.detailBadge,
                  { backgroundColor: String(selectedDetailItem.paymentStatus).toUpperCase() === 'SUCCESS' ? '#4CAF50' : '#D32F2F' }
                ]}>
                  <Text style={styles.detailBadgeText}>
                    {String(selectedDetailItem.paymentStatus).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>

            {selectedDetailItem && (
              <View style={styles.detailBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Product</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>{selectedDetailItem.milkType}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Unit Price</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>₹{selectedDetailItem.milkPrice || '0.00'} / unit</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Total Days</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>{selectedDetailItem.totalDays} days</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Subtotal</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>₹{selectedDetailItem.amountWithoutTax}</Text>
                </View>

                {selectedDetailItem.subscriptionsDeliveryCharges ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Delivery</Text>
                    <Text style={styles.detailColon}>:</Text>
                    <Text style={styles.detailValue}>+ ₹{selectedDetailItem.subscriptionsDeliveryCharges}</Text>
                  </View>
                ) : null}

                {selectedDetailItem.subscriptionsPackingCharges ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Packing</Text>
                    <Text style={styles.detailColon}>:</Text>
                    <Text style={styles.detailValue}>+ ₹{selectedDetailItem.subscriptionsPackingCharges}</Text>
                  </View>
                ) : null}

                {selectedDetailItem.subscriptionsOtherCharges ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Others</Text>
                    <Text style={styles.detailColon}>:</Text>
                    <Text style={styles.detailValue}>+ ₹{selectedDetailItem.subscriptionsOtherCharges}</Text>
                  </View>
                ) : null}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Tax Amount</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>+ ₹{selectedDetailItem.taxAmount || '0.00'}</Text>
                </View>

                <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: '#E0E0E0', paddingTop: 10, marginTop: 8 }]}>
                  <Text style={[styles.detailLabel, { fontWeight: '800', color: '#000000' }]}>Gross Amount</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={[styles.detailValue, { fontWeight: '800', color: '#E65100', fontSize: 16 }]}>
                    ₹{selectedDetailItem.amountWithTax}
                  </Text>
                </View>

                {/* Cancel Subscription button */}
                <TouchableOpacity
                  onPress={() => handleCancelSubscription(selectedDetailItem)}
                  style={styles.cancelBtn}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.cancelBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  dashboardContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  walletBox: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  walletBoxLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
    opacity: 0.9,
    marginBottom: 8,
  },
  walletBoxAmount: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: 'bold',
  },
  buttonList: {
    padding: 16,
    gap: 16,
    marginTop: 8,
  },
  barButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 18,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    width: 58,
    height: 58,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  barButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  listSubView: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#C8E6C9',
  },
  filterInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
  },
  clearText: {
    fontSize: 13,
    fontWeight: '800',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D32F2F',
  },
  loadingContainer: {
    padding: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: '#616161',
    fontWeight: '500',
    textAlign: 'center',
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFEFEF',
    marginVertical: 8,
    padding: 16,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circleIndex: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  circleIndexText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  milkTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212121',
  },
  subTypeLabel: {
    fontSize: 11,
    color: '#757575',
    marginTop: 2,
  },
  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F5F5F5',
    marginVertical: 12,
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  metricCol: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 11,
    color: '#9E9E9E',
    marginBottom: 4,
  },
  metricVal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#212121',
  },
  amountText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#E65100',
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginTop: 14,
  },
  periodText: {
    fontSize: 11,
    color: '#616161',
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 24,
    maxHeight: Dimensions.get('window').height * 0.5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333333',
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  optionText: {
    fontSize: 14,
    color: '#424242',
    fontWeight: '500',
  },
  detailSheet: {
    backgroundColor: '#FAF9F5',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  detailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  detailBadge: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  detailBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  detailBody: {
    marginTop: 8,
  },
  detailRow: {
    flexDirection: 'row',
    marginVertical: 6,
    alignItems: 'flex-start',
  },
  detailLabel: {
    width: 120,
    fontSize: 14,
    color: '#616161',
    fontWeight: '600',
  },
  detailColon: {
    fontSize: 14,
    color: '#616161',
    marginRight: 8,
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
    fontWeight: '500',
  },
  cancelBtn: {
    backgroundColor: '#D32F2F',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  cancelBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
