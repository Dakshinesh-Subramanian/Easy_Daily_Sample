import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useColorScheme } from '../hooks/useColorScheme';
import { apiService } from '../services/apiService';
import { resolveHomeTheme } from '../utils/homeTheme';
import { useAuth } from './AuthContext';
import { useStoredAppTheme } from './HomePage';

// High fidelity styling colors from screenshot
const TEXT_DARK = '#111827';
const TEXT_MUTED = '#757575';
const BORDER_GREY = '#E0E0E0';
const EDIT_YELLOW = '#FFC107';
const RED_CANCEL = '#D32F2F';
const GREEN_UPDATE = '#4CAF50';
const WALLET_RED = '#E64A19';
const WALLET_GREEN = '#2E7D32';

interface ActiveSubscription {
  id: number;
  subscriptionuniqueID: string | null;
  startFrom: string;
  endDate: string;
  subcriptionMonth: number;
  subcriptionYear: number;
  totalDays: number;
  quantity: string;
  taxPercentage: string;
  amountWithoutTax: string;
  taxAmount: string;
  amountWithTax: string;
  subcriptionType: 'PREPAID' | 'POSTPAID';
  allowEditSubcription: boolean;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  milkTypeID: number;
  milkType: string;
  milkShortName: string;
  productMetric: string;
  productNetWeight: string;
  milkPrice: string;
  subMode: string;
  deliverySlot: string;
  subcriptionSubType: string | null;
  enabled: boolean;
  expired: boolean;
}

interface DeliveryItem {
  id: number;
  day: number;
  month: number;
  year: number;
  date: string;
  subcriptionType: string;
  actualDeliveryQuantity: string;
  quantity: string;
  milkTypeID: number;
  milkPrice: string;
  taxPercentage: string;
  milkType: string;
  milkShortName: string;
  productMetric: string;
  productNetWeight: string;
  status: string;
  reason: string | null;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  subscriptionsID: number;
  usersID: number;
  deliveryboyID: number;
  deliveredTime: string | null;
  deliverySlot: string;
  deliveryPackStatus: string | null;
  locationId: number;
  enabled: boolean;
  edited: boolean;
}

type ScreenMode = 'list' | 'history' | 'edit';

interface MySubscriptionTabScreenProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  onBack: () => void;
}

export default function MySubscriptionTabScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  onBack,
}: MySubscriptionTabScreenProps) {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();

  // Screen state
  const [screenMode, setScreenMode] = useState<ScreenMode>('list');
  const [loading, setLoading] = useState(true);
  const [activeSubs, setActiveSubs] = useState<ActiveSubscription[]>([]);
  const [selectedSub, setSelectedSub] = useState<ActiveSubscription | null>(null);

  // History/Delivery List state
  const [historyLoading, setHistoryLoading] = useState(false);
  const [deliveryList, setDeliveryList] = useState<DeliveryItem[]>([]);
  const [selectedHistProduct, setSelectedHistProduct] = useState<string | null>(null);

  // Wallet and max limit state from API
  const [walletBalance, setWalletBalance] = useState('0.00');
  const [maxEditLimit, setMaxEditLimit] = useState(5);
  const [walletModalVisible, setWalletModalVisible] = useState(false);

  // Edit states
  const [selectedHistItem, setSelectedHistItem] = useState<DeliveryItem | null>(null);
  const [editQty, setEditQty] = useState(1);
  const [updating, setUpdating] = useState(false);

  // --- Back pressed handling and Header integration ---
  const screenModeRef = useRef(screenMode);
  screenModeRef.current = screenMode;

  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  // Track where edit was entered from ('list' or 'history')
  const editSourceRef = useRef<'list' | 'history'>('history');

  // Stable back handler
  const handleBack = useCallback(() => {
    if (screenModeRef.current === 'edit') {
      if (editSourceRef.current === 'list') {
        setScreenMode('list');
      } else {
        setScreenMode('history');
      }
    } else if (screenModeRef.current === 'history') {
      setScreenMode('list');
    } else {
      if (onBackRef.current) {
        onBackRef.current();
      }
    }
  }, []);

  const isFocused = useIsFocused();

  // Update Drawer headers dynamically
  useEffect(() => {
    if (!isFocused) return;

    let title = 'My Subscriptions';
    if (screenMode === 'history') {
      title = 'Subscription History';
    } else if (screenMode === 'edit') {
      title = 'Edit Subscription';
    }

    setDrawerHeaderTitle(title);

    const showBack = screenMode !== 'list';
    setShowDrawerBackButton(showBack);

    if (showBack) {
      setOnDrawerBackPress(() => handleBack);
    } else {
      setOnDrawerBackPress(() => () => {
        if (onBackRef.current) {
          onBackRef.current();
        }
      });
    }

    return () => {
      setDrawerHeaderTitle('');
      setShowDrawerBackButton(false);
      setOnDrawerBackPress(null);
    };
  }, [isFocused, screenMode, setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress, handleBack]);

  // Intercept hardware back button on Android
  useFocusEffect(
    useCallback(() => {
      const onHardwareBack = () => {
        if (screenModeRef.current === 'edit') {
          if (editSourceRef.current === 'list') {
            setScreenMode('list');
          } else {
            setScreenMode('history');
          }
          return true;
        } else if (screenModeRef.current === 'history') {
          setScreenMode('list');
          return true;
        }
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
      return () => {
        subscription.remove();
      };
    }, [])
  );

  // Helper to format date into "Fri, Jul 03 2026"
  const formatDisplayDate = (dateStr: string): string => {
    if (!dateStr) return '';
    let day, month, year;
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    if (parts[0].length === 4) {
      // YYYY-MM-DD
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      day = parseInt(parts[2], 10);
    } else {
      // DD-MM-YYYY
      day = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      year = parseInt(parts[2], 10);
    }

    const date = new Date(year, month, day);
    if (isNaN(date.getTime())) return dateStr;

    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const ddd = daysOfWeek[date.getDay()];
    const mmm = months[date.getMonth()];
    const dd = String(day).padStart(2, '0');

    return `${ddd}, ${mmm} ${dd} ${year}`;
  };

  // Fetch active subscriptions list
  const fetchSubscriptions = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await apiService.getSubscriptionListEdit(authToken);
      if (res.success && res.data) {
        const list = res.data.response?.activeSubscriptions || [];
        setActiveSubs(list);
      } else {
        console.warn('Failed to load subscriptions list:', res.error);
      }
    } catch (e) {
      console.error('Error fetching subscriptions:', e);
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  // Format date helper: 2026-07-01 -> Jun 30, 2026 or similar format
  const formatCreatedAt = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const year = parts[0];
        const monthIndex = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        return `${months[monthIndex]} ${day}, ${year}`;
      }
    } catch (e) { }
    return dateStr;
  };

  // Helper: build a consistent product key from any item shape
  const getProdKey = (item: any): string => {
    const short = item.milkShortName || item.productName || item.productCode || item.milkType || 'FCM';
    const weight = item.productNetWeight || item.netWeight || '500';
    const metric = item.productMetric || item.metric || 'ml';
    return `${short} ${weight}/${metric}`;
  };

  // Load delivery list and wallet info for Screen 2
  const loadDeliveryListDetails = async (subItem: ActiveSubscription) => {
    setSelectedSub(subItem);
    setScreenMode('history');
    setHistoryLoading(true);
    try {
      const res = await apiService.getSubscriptionDeliveryListEdit(authToken!, subItem.id);
      if (res.success && res.data) {
        const responseData = res.data.response || {};
        const list = responseData.deliveryList || [];
        setDeliveryList(list);

        // Extract wallet and limit details
        const walletInfo = responseData.walletInfo || {};
        setWalletBalance(walletInfo.walletBal || walletInfo.userWalletLimit || '0.00');
        setMaxEditLimit(responseData.subscriptionEditMaxLimit ?? 5);

        // Pre-select the key matching the current sub item
        const key = getProdKey(subItem);
        setSelectedHistProduct(key);
      } else {
        Alert.alert('Error', res.error || 'Failed to fetch subscription delivery details.');
      }
    } catch (e) {
      console.error('Error loading subscription delivery details:', e);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Trigger Edit Flow (opens Wallet Info modal first)
  const triggerEditFlow = async (subItem: ActiveSubscription) => {
    setSelectedSub(subItem);
    setLoading(true);
    try {
      // 1. Fetch wallet balance
      const walletRes = await apiService.getWalletBalance(authToken!);
      const resp = walletRes.data.response;
      const balance = (typeof resp === 'string' || typeof resp === 'number')
        ? String(resp)
        : (resp?.walletAmount || walletRes.data?.walletAmount || '0.00');
      setWalletBalance(balance);

      // 2. Fetch the delivery list to find the next delivery date
      const res = await apiService.getSubscriptionDeliveryListEdit(authToken!, subItem.id);
      if (res.success && res.data) {
        const responseData = res.data.response || {};
        const list: DeliveryItem[] = responseData.deliveryList || [];
        setDeliveryList(list);

        setMaxEditLimit(responseData.subscriptionEditMaxLimit ?? 5);

        // Find the first "NOT DELIVERED" delivery item
        const nextDelivery = list.find(item => item.status === 'NOT DELIVERED') || list[0];

        if (nextDelivery) {
          setSelectedHistItem(nextDelivery);
          setEditQty(parseInt(nextDelivery.quantity, 10) || 1);
          editSourceRef.current = 'list';
          // Navigate to edit screen
          setScreenMode('edit');
          // Show Wallet Info popup
          setWalletModalVisible(true);
        } else {
          Alert.alert('Info', 'No upcoming deliveries found to update.');
        }
      } else {
        Alert.alert('Error', res.error || 'Failed to fetch subscription delivery details.');
      }
    } catch (e) {
      console.error('Error triggering edit flow:', e);
      Alert.alert('Error', 'Unable to initiate update flow.');
    } finally {
      setLoading(false);
    }
  };

  // Enter editing screen for a specific delivery day row click
  const handleRowClick = (item: DeliveryItem) => {
    if (!selectedSub) return;
    setSelectedHistItem(item);
    setEditQty(parseInt(item.quantity, 10) || 1);
    editSourceRef.current = 'history';
    setScreenMode('edit');
  };

  // Perform the quantity update (Screen 3 submit)
  const handleUpdateSubscription = async () => {
    if (!selectedSub || !selectedHistItem || !authToken) return;
    setUpdating(true);
    try {
      const isPrepaid = selectedSub.subcriptionType === 'PREPAID';
      const dates = [selectedHistItem.date];
      const quantities = [editQty];
      const slots = [selectedHistItem.deliverySlot || '6AM-8AM'];

      let res;
      if (isPrepaid) {
        res = await apiService.updatePrepaidSubscription(
          authToken,
          selectedSub.id,
          dates,
          quantities,
          slots
        );
      } else {
        res = await apiService.updatePostpaidSubscription(
          authToken,
          selectedSub.id,
          dates,
          quantities,
          slots
        );
      }

      if (res.success) {
        Alert.alert(
          'Success',
          'Subscription quantity successfully updated.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Return to active subscription list mode without reloading details or cards
                setScreenMode('list');
              }
            }
          ]
        );
      } else {
        Alert.alert('Failed to Update', res.error || 'API error during update.');
      }
    } catch (e) {
      console.error('Error updating subscription:', e);
      Alert.alert('Error', 'Unable to complete update.');
    } finally {
      setUpdating(false);
    }
  };

  // --- SCREEN 1: Active Subscriptions List ---
  const renderList = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={ht.primary} />
        </View>
      );
    }

    if (activeSubs.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No active subscriptions found</Text>
        </View>
      );
    }

    return (
      <FlatList
        data={activeSubs}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.gridCard}
            activeOpacity={0.9}
            onPress={() => loadDeliveryListDetails(item)}
          >
            {/* Row 1 */}
            <View style={styles.gridRow}>
              <View style={[styles.gridCell, styles.borderRight]}>
                <Text style={styles.gridCellBoldText}>{item.subcriptionType}</Text>
              </View>
              <View style={styles.gridCell}>
                <Text style={styles.gridCellText}>{item.milkType}</Text>
              </View>
            </View>

            <View style={styles.gridDivider} />

            {/* Row 2 */}
            <View style={styles.gridRow}>
              <View style={[styles.gridCell, styles.borderRight]}>
                <Text style={styles.gridCellLabel}>Start From : {item.startFrom}</Text>
              </View>
              <View style={styles.gridCell}>
                <Text style={styles.gridCellLabel}>Ends On : {item.endDate}</Text>
              </View>
            </View>

            <View style={styles.gridDivider} />

            {/* Row 3 */}
            <View style={styles.gridRow}>
              <View style={[styles.gridCell, styles.borderRight]}>
                <Text style={styles.gridCellLabel}>
                  {item.quantity}/{item.productNetWeight} {item.productMetric}
                </Text>
                <Text style={styles.gridCellLabel}>{item.deliverySlot}</Text>
              </View>
              <View style={styles.gridCell}>
                <Text style={styles.gridCellLabel}>{item.totalDays} Days</Text>
                <Text style={styles.gridCellLabel}>{item.subMode}</Text>
              </View>
            </View>

            <View style={styles.gridDivider} />

            {/* Row 4 */}
            <View style={styles.gridRow}>
              <View style={[styles.gridCell, styles.borderRight]}>
                <Text style={styles.gridCellSubText}>{formatCreatedAt(item.createdAt)}</Text>
              </View>
              <View style={[styles.gridCell, { padding: 0 }]}>
                {item.allowEditSubcription ? (
                  <TouchableOpacity
                    style={[styles.gridEditBtn, { backgroundColor: EDIT_YELLOW }]}
                    activeOpacity={0.8}
                    onPress={(e) => {
                      e.stopPropagation();
                      triggerEditFlow(item);
                    }}
                  >
                    <Text style={styles.gridEditBtnText}>EDIT</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.lockedCell}>
                    <Text style={[styles.gridCellSubText, { color: '#9E9E9E' }]}>LOCKED</Text>
                  </View>
                )}
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    );
  };

  // --- SCREEN 2: Subscription History Detail (Spreadsheet Style) ---
  const renderHistory = () => {
    if (historyLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={ht.primary} />
        </View>
      );
    }

    // Filter history list by currently selected product key or subscription ID
    const currentKey = selectedHistProduct || (selectedSub ? getProdKey(selectedSub) : '');
    const filteredHistory = deliveryList.filter((item) => {
      const matchesSubId = selectedSub && item.subscriptionsID === selectedSub.id;
      if (matchesSubId) return true;
      return getProdKey(item) === currentKey;
    });

    // Parent base subscription quantity
    const parentQty = selectedSub ? parseInt(selectedSub.quantity, 10) || 1 : 1;

    // Calculate totals
    const totalSubscribed = filteredHistory.reduce((acc, item) => acc + (parseInt(item.quantity, 10) || 0), 0);
    const totalChanged = 0;
    const totalDelivered = filteredHistory.reduce((acc, item) => {
      if (item.status === 'DELIVERED') {
        return acc + (parseInt(item.actualDeliveryQuantity, 10) || 0);
      }
      return acc;
    }, 0);

    const priceNum = selectedSub ? parseFloat(selectedSub.milkPrice || '0') : 0;
    const totalPrice = totalSubscribed * priceNum;

    // Get abbreviations mappings
    const uniqueLegendsMap = new Map<string, string>();
    activeSubs.forEach((item) => {
      const short = String(item.milkShortName || '').trim();
      const full = String(item.milkType || '').trim();
      if (short && full) uniqueLegendsMap.set(short, full);
    });
    const legends = Array.from(uniqueLegendsMap.entries());

    // Product tab pills
    const productsList = Array.from(new Set(activeSubs.map(getProdKey)));

    return (
      <View style={styles.flexContainer}>
        {/* Legends Container */}
        <View style={styles.legendContainer}>
          <View style={styles.leftLegend}>
            {legends.map(([short, full]) => (
              <Text key={short} style={styles.legendText}>
                {short} = {full}
              </Text>
            ))}
          </View>
          <View style={styles.rightLegend}>
            <Text style={styles.legendText}>S * Subscribed</Text>
            <Text style={styles.legendText}>C * Changed</Text>
            <Text style={styles.legendText}>D * Delivered</Text>
          </View>
        </View>

        {/* Product Pills Bar */}
        <View style={[styles.pillsContainer, { backgroundColor: ht.primary }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScroll}>
            {productsList.map((prod) => {
              const isSelected = selectedHistProduct === prod;
              return (
                <TouchableOpacity
                  key={prod}
                  onPress={() => {
                    const foundSub = activeSubs.find(sub => getProdKey(sub) === prod);
                    if (foundSub) {
                      loadDeliveryListDetails(foundSub);
                    } else {
                      setSelectedHistProduct(prod);
                    }
                  }}
                  style={[
                    styles.pill,
                    { backgroundColor: isSelected ? '#FFFFFF' : 'transparent' },
                  ]}
                >
                  <Text style={[styles.pillText, { color: isSelected ? ht.primary : '#FFFFFF' }]}>
                    {prod}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Summary Row */}
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            {totalSubscribed}S+0C={totalDelivered}D
          </Text>
          <Text style={styles.summaryText}>
            {totalSubscribed}* ₹{priceNum.toFixed(1)}={totalPrice > 0 ? `₹${totalPrice.toFixed(2)}` : '-'}
          </Text>
        </View>

        {/* Table Headers */}
        <View style={[styles.tableHeader, { backgroundColor: ht.primary }]}>
          <Text style={[styles.headerCell, { flex: 1.6, textAlign: 'left' }]}>Date</Text>
          <Text style={[styles.headerCell, { flex: 1.8 }]}>Subscribed</Text>
          <Text style={[styles.headerCell, { flex: 1.3 }]}>Changed</Text>
          <Text style={[styles.headerCell, { flex: 1.4 }]}>Delivered</Text>
        </View>

        {/* Table Rows */}
        {filteredHistory.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No subscription history available</Text>
          </View>
        ) : (
          <FlatList
            data={filteredHistory}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => {
              const itemQty = parseInt(item.quantity, 10) || 0;

              const isNotDelivered = item.status === 'NOT DELIVERED';
              const isDelivered = item.status === 'DELIVERED';

              let rowBg = '#FFFFFF';
              let textColor = '#212121';
              let subTextColor = '#757575';

              if (isNotDelivered) {
                rowBg = '#EF5350'; // Solid red-orange background
                textColor = '#FFFFFF';
                subTextColor = '#FFCDD2'; // Lighter pink-red color matching the screenshot
              } else if (isDelivered) {
                rowBg = '#4CAF50'; // Solid green background
                textColor = '#FFFFFF';
                subTextColor = '#C8E6C9';
              }

              return (
                <TouchableOpacity
                  style={[styles.tableRow, { backgroundColor: rowBg }]}
                  onPress={() => handleRowClick(item)}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1.6, alignItems: 'flex-start' }}>
                    <Text style={[styles.rowText, { color: textColor }]}>{item.date || '—'}</Text>
                    <Text style={[styles.subRowText, { color: subTextColor }]}>{item.deliverySlot || '—'}</Text>
                  </View>
                  <Text style={[styles.rowCell, { flex: 1.8, color: textColor }]}>{item.quantity || '0'}</Text>
                  <Text style={[styles.rowCell, { flex: 1.3, color: textColor }]}>-</Text>
                  <Text style={[styles.rowCell, { flex: 1.4, color: textColor }]}>
                    {item.status === 'DELIVERED' ? item.actualDeliveryQuantity : '-'}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        )}
      </View>
    );
  };

  // --- SCREEN 3: Edit Subscription Quantity (Screenshot 2 style) ---
  const renderEdit = () => {
    if (!selectedSub || !selectedHistItem) return null;
    return (
      <View style={styles.editContainer}>
        {/* Single Row layout matching Screenshot 2 */}
        <View style={styles.editRowLayout}>
          <Text style={styles.editDateText}>
            {formatDisplayDate(selectedHistItem.date)}  {selectedHistItem.deliverySlot}
          </Text>
          <View style={styles.qtyControls}>
            <TouchableOpacity
              style={styles.qtyRoundBtn}
              onPress={() => setEditQty((q) => Math.max(0, q - 1))}
            >
              <Ionicons name="remove" size={18} color="#2E7D32" />
            </TouchableOpacity>

            <Text style={styles.qtyText}>
              <Text style={{ fontWeight: '700', fontSize: 16 }}>{editQty}</Text> / {selectedSub.productNetWeight} {selectedSub.productMetric}
            </Text>

            <TouchableOpacity
              style={styles.qtyRoundBtn}
              onPress={() => setEditQty((q) => Math.min(maxEditLimit, q + 1))}
            >
              <Ionicons name="add" size={18} color="#2E7D32" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.editActionRow}>
          <TouchableOpacity
            style={[styles.editActionBtn, { backgroundColor: RED_CANCEL }]}
            onPress={() => setScreenMode(editSourceRef.current)}
            disabled={updating}
          >
            <Text style={styles.editActionText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.editActionBtn, { backgroundColor: EDIT_YELLOW }]}
            onPress={handleUpdateSubscription}
            disabled={updating}
          >
            {updating ? (
              <ActivityIndicator size="small" color="#000000" />
            ) : (
              <Text style={[styles.editActionText, { color: '#000000' }]}>Update</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Header label based on current mode
  return (
    <View style={styles.container}>

      {/* Screen body */}
      <View style={styles.flexContainer}>
        {screenMode === 'list' && renderList()}
        {screenMode === 'history' && renderHistory()}
        {screenMode === 'edit' && renderEdit()}
      </View>

      {/* --- SCREEN 4: Wallet Info Modal Bottom Sheet --- */}
      <Modal
        visible={walletModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setWalletModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.dismissOverlay}
            onPress={() => setWalletModalVisible(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.dragHandle} />
            <Text style={[styles.walletTitle, { color: '#2E7D32' }]}>WALLET INFO</Text>
            <Text style={styles.walletText}>
              Your wallet balance is ₹ {(() => {
                const val = parseFloat(walletBalance);
                return isNaN(val) ? '0.0' : val.toFixed(1);
              })()}
            </Text>
            <Text style={styles.walletSubText}>
              You can Add/Edit Subscription up to ₹ {(() => {
                const val = parseFloat(walletBalance);
                return isNaN(val) ? '0.0' : val.toFixed(1);
              })()}
            </Text>

            <View style={styles.walletBtnRow}>
              <TouchableOpacity
                style={[styles.walletBtn, { backgroundColor: '#D84315' }]}
                onPress={() => {
                  setWalletModalVisible(false);
                  navigation.navigate('Wallet');
                }}
              >
                <Text style={styles.walletBtnText}>ADD MONEY</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.walletBtn, { backgroundColor: '#2E7D32' }]}
                onPress={() => {
                  setWalletModalVisible(false);
                }}
              >
                <Text style={styles.walletBtnText}>CONTINUE TO EDIT</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  flexContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: TEXT_MUTED,
    fontWeight: '500',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  backButtonHeader: {
    padding: 4,
  },
  listContent: {
    padding: 16,
    gap: 16,
  },
  gridCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER_GREY,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    marginBottom: 16,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  gridCell: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  borderRight: {
    borderRightWidth: 1,
    borderRightColor: BORDER_GREY,
  },
  gridDivider: {
    height: 1,
    backgroundColor: BORDER_GREY,
  },
  gridCellBoldText: {
    fontWeight: '700',
    fontSize: 13,
    color: TEXT_DARK,
    textAlign: 'center',
  },
  gridCellText: {
    fontWeight: '600',
    fontSize: 13,
    color: TEXT_DARK,
    textAlign: 'center',
  },
  gridCellLabel: {
    fontSize: 12,
    color: TEXT_DARK,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 18,
  },
  gridCellSubText: {
    fontSize: 12,
    color: TEXT_MUTED,
    fontWeight: '500',
    textAlign: 'center',
  },
  gridEditBtn: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
    paddingVertical: 10,
  },
  gridEditBtnText: {
    fontWeight: '700',
    fontSize: 13,
    color: '#000000',
    textAlign: 'center',
  },
  lockedCell: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    alignSelf: 'stretch',
  },

  // History styles
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: BORDER_GREY,
  },
  leftLegend: {
    flex: 1.4,
  },
  rightLegend: {
    flex: 1,
    alignItems: 'flex-end',
  },
  legendText: {
    fontSize: 11,
    color: '#424242',
    lineHeight: 15,
    fontWeight: '500',
  },
  pillsContainer: {
    paddingVertical: 8,
  },
  pillsScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: BORDER_GREY,
  },
  summaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: TEXT_DARK,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  headerCell: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: BORDER_GREY,
  },
  tableRowHighlight: {
    backgroundColor: '#FFCDD2',
  },
  rowCell: {
    fontSize: 12,
    fontWeight: '600',
    color: TEXT_DARK,
    textAlign: 'center',
  },
  rowText: {
    fontSize: 12,
    color: TEXT_DARK,
    fontWeight: '600',
  },
  subRowText: {
    fontSize: 10,
    color: TEXT_MUTED,
  },

  // Edit Styles (High Fidelity matching Screenshot 2)
  editContainer: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
    backgroundColor: '#FAFAF9',
  },
  editRowLayout: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_GREY,
  },
  editDateText: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_DARK,
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyRoundBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_DARK,
    textAlign: 'center',
  },
  editActionRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  editActionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  editActionText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },

  // Modal styles (Bottom Sheet)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 30,
    alignItems: 'center',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
    marginBottom: 20,
  },
  walletTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },
  walletText: {
    fontSize: 15,
    color: TEXT_DARK,
    fontWeight: '600',
    marginBottom: 8,
  },
  walletSubText: {
    fontSize: 14,
    color: TEXT_MUTED,
    fontWeight: '500',
    marginBottom: 24,
  },
  walletBtnRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  walletBtn: {
    flex: 1,
    height: 48,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  walletBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
});
