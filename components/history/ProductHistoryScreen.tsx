import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Modal,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '../../hooks/useColorScheme';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useStoredAppTheme } from '../HomePage';
import { useAuth } from '../AuthContext';
import { apiService } from '../../services/apiService';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ProductHistoryScreenProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  onBack: () => void;
}

const isFutureDateOrToday = (dateStr: string): boolean => {
  if (!dateStr) return false;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return false;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // 0-indexed month
  const year = parseInt(parts[2], 10);
  
  const itemDate = new Date(year, month, day);
  
  // Get today's date (with time set to 00:00:00 to compare dates only)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Include today's date (>=) so Action button appears for today AND future dates
  return itemDate.getTime() >= today.getTime();
};

export default function ProductHistoryScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  onBack,
}: ProductHistoryScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dataList, setDataList] = useState<any[]>([]);
  const [message, setMessage] = useState<string>('There is no product that was rescheduled');

  // Modals Visibility
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<any | null>(null);

  // Action Menu Modal
  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [selectedActionItem, setSelectedActionItem] = useState<any | null>(null);

  // Reschedule custom Modal States
  const [rescheduleModalVisible, setRescheduleModalVisible] = useState(false);
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState(''); // DD-MM-YYYY
  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const [calendarViewDate, setCalendarViewDate] = useState(new Date());
  const [calendarSelectedDate, setCalendarSelectedDate] = useState<Date | null>(null);

  const handleDeleteOrder = (item: any) => {
    if (!item) return;
    Alert.alert(
      'Delete Order History',
      'Are you sure you want to delete this order history item?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Delete',
          style: 'destructive',
          onPress: () => {
            setDetailModalVisible(false);
            setDataList((prev) => prev.filter((d) => d.id !== item.id));
            Alert.alert('Success', 'Order history item deleted successfully.');
          }
        }
      ]
    );
  };

  const handleActionSelect = async (actionType: 'reschedule' | 'cancel') => {
    if (!selectedActionItem) return;
    setActionModalVisible(false);

    if (actionType === 'reschedule') {
      setRescheduleDate('');
      setRescheduleReason('');
      setCalendarSelectedDate(new Date());
      setCalendarViewDate(new Date());
      setRescheduleModalVisible(true);
    } else if (actionType === 'cancel') {
      Alert.alert(
        'Cancel Order',
        'Are you sure you want to cancel this order?',
        [
          { text: 'No', style: 'cancel' },
          {
            text: 'Yes, Cancel',
            style: 'destructive',
            onPress: async () => {
              setLoading(true);
              if (authToken) {
                const deliveryId = String(selectedActionItem.deliveryListId || selectedActionItem.id);
                const res = await apiService.cancelProductOrder(authToken, deliveryId);
                if (!res.success) {
                  setLoading(false);
                  Alert.alert('Error', res.error || 'Failed to cancel the order.');
                  return;
                }
                Alert.alert('Success', res.data?.message || 'Product Order Delivery Cancelled Successfully.');
              }

              // 1. Remove from product history
              const updatedList = dataList.filter((item) => item.id !== selectedActionItem.id);
              setDataList(updatedList);
              await AsyncStorage.setItem('PRODUCT_HISTORY_DATA', JSON.stringify(updatedList));

              // 2. Load cancellation history, add this item, and save
              let cancellationList = [];
              const cachedCancel = await AsyncStorage.getItem('CANCELLATION_HISTORY_DATA');
              if (cachedCancel) {
                cancellationList = JSON.parse(cachedCancel);
              }

              const newItem = {
                ...selectedActionItem,
                deliveryStatus: 'CANCELLED',
              };

              cancellationList.unshift(newItem);
              await AsyncStorage.setItem('CANCELLATION_HISTORY_DATA', JSON.stringify(cancellationList));
              setLoading(false);
            }
          }
        ]
      );
    }
  };

  const handleRescheduleSubmit = async () => {
    if (!selectedActionItem || !rescheduleDate) return;

    setLoading(true);
    setRescheduleModalVisible(false);

    if (authToken) {
      const deliveryId = String(selectedActionItem.deliveryListId || selectedActionItem.id);
      const qty = String(selectedActionItem.quantity || '1');
      const res = await apiService.rescheduleProductOrder(
        authToken,
        deliveryId,
        qty,
        rescheduleDate,
        rescheduleReason || 'Testing'
      );

      if (!res.success) {
        setLoading(false);
        Alert.alert('Error', res.error || 'Failed to reschedule the order.');
        return;
      }
      Alert.alert('Success', res.data?.message || 'Product Order Delivery Date was successfully changed.');
    }

    // 1. Remove from product history
    const updatedList = dataList.filter((item) => item.id !== selectedActionItem.id);
    setDataList(updatedList);
    await AsyncStorage.setItem('PRODUCT_HISTORY_DATA', JSON.stringify(updatedList));

    // 2. Load reschedule history, add this item, and save
    let rescheduleList = [];
    const cachedResched = await AsyncStorage.getItem('RESCHEDULE_HISTORY_DATA');
    if (cachedResched) {
      rescheduleList = JSON.parse(cachedResched);
    }

    const newItem = {
      ...selectedActionItem,
      rescheduleDate: rescheduleDate,
      rescheduleReason: rescheduleReason || null,
      deliveryStatus: 'NOT DELIVERED'
    };

    rescheduleList.unshift(newItem);
    await AsyncStorage.setItem('RESCHEDULE_HISTORY_DATA', JSON.stringify(rescheduleList));
    setLoading(false);
  };

  // Active Filters & Sorting
  const [activeFilter, setActiveFilter] = useState<'all' | 'pickup' | 'delivery' | 'insta'>('all');
  const [activeSort, setActiveSort] = useState<'all' | 'order' | 'name' | 'date' | 'insta'>('all');

  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    setDrawerHeaderTitle('Product History');
    setShowDrawerBackButton(true);
    setOnDrawerBackPress(() => () => {
      if (onBackRef.current) {
        onBackRef.current();
      }
    });

    return () => {
      setDrawerHeaderTitle('');
      setShowDrawerBackButton(false);
      setOnDrawerBackPress(null);
    };
  }, [setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress]);

  useEffect(() => {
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

    return () => {
      setDrawerHeaderRight(null);
    };
  }, [setDrawerHeaderRight, activeFilter, activeSort, ht.toolbarText]);

  const loadFallbackMockItems = useCallback(async () => {
    const list = [
      {
        id: 1001,
        deliveryListId: 549991,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 5,
        month: 7,
        year: 2026,
        orderDate: "05-07-2026",
        productName: "Pb 50Nos",
        productShortName: "Pb",
        productMetric: "Nos",
        productNetWeight: "50",
        productPrice: "250.00",
        quantity: "10",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 999,
        deliveryListId: 549999,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 30,
        month: 6,
        year: 2026,
        orderDate: "30-06-2026",
        productName: "Pb 50Nos",
        productShortName: "Pb",
        productMetric: "Nos",
        productNetWeight: "50",
        productPrice: "250.00",
        quantity: "10",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 101,
        deliveryListId: 543880,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 28,
        month: 8,
        year: 2025,
        orderDate: "28-08-2025",
        rescheduleDate: "30-08-2025",
        productName: "HAPPY COMBO 1",
        productShortName: "HAPPY COMBO 1",
        productMetric: "Kg",
        productNetWeight: "1",
        productPrice: "999.00",
        quantity: "1",
        deliverySlot: "5PM-7PM",
        orderType: "Schedule Order",
      },
      {
        id: 100,
        deliveryListId: 543768,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 5,
        month: 8,
        year: 2025,
        orderDate: "05-08-2025",
        rescheduleDate: "06-08-2025",
        productName: "A2 Milk",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "665.00",
        quantity: "1",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 98,
        deliveryListId: 543732,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 15,
        month: 7,
        year: 2025,
        orderDate: "15-07-2025",
        rescheduleDate: "30-07-2025",
        productName: "A2 Milk",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "665.00",
        quantity: "1",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 99,
        deliveryListId: 543732,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 30,
        month: 7,
        year: 2025,
        orderDate: "30-07-2025",
        rescheduleDate: "05-08-2025",
        productName: "A2 Milk",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "665.00",
        quantity: "1",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 89,
        deliveryListId: 543463,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 21,
        month: 3,
        year: 2025,
        orderDate: "21-03-2025",
        rescheduleDate: "25-03-2025",
        productName: "FCM (min 60 ) DEALER",
        productShortName: "fcm 60",
        productMetric: "ml",
        productNetWeight: "1000",
        productPrice: "45.00",
        quantity: "1",
        deliverySlot: "5PM-7PM",
        orderType: "Schedule Order",
      },
      {
        id: 77,
        deliveryListId: 541516,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 25,
        month: 7,
        year: 2024,
        orderDate: "25-07-2024",
        rescheduleDate: "18-07-2024",
        productName: "A2 Milk",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "95.00",
        quantity: "1",
        deliverySlot: "Morning",
        orderType: "Multi Days Delivery With Multiple Products",
      },
      {
        id: 73,
        deliveryListId: 540942,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 29,
        month: 5,
        year: 2024,
        orderDate: "29-05-2024",
        rescheduleDate: "30-05-2024",
        productName: "Himalaya baby Powder",
        productShortName: "Himalaya baby Powder",
        productMetric: "gm",
        productNetWeight: "500",
        productPrice: "100.00",
        quantity: "2",
        deliverySlot: "Morning",
        orderType: "Multi Days Delivery With Multiple Products",
      },
      {
        id: 71,
        deliveryListId: 540939,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 29,
        month: 5,
        year: 2024,
        orderDate: "29-05-2024",
        rescheduleDate: "30-05-2024",
        productName: "Fresh Cow Milk",
        productShortName: "Cm",
        productMetric: "ml",
        productNetWeight: "500",
        productPrice: "30.00",
        quantity: "1",
        deliverySlot: "Morning",
        orderType: "Multi Days Delivery With Multiple Products",
      }
    ];
    setDataList(list);
    await AsyncStorage.setItem('PRODUCT_HISTORY_DATA', JSON.stringify(list));
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Initial quick load from cache
      const cached = await AsyncStorage.getItem('PRODUCT_HISTORY_DATA');
      if (cached) {
        setDataList(JSON.parse(cached));
      }

      if (!authToken) {
        if (!cached) {
          await loadFallbackMockItems();
        }
        setMessage('');
        setLoading(false);
        return;
      }

      // 2. Always fetch fresh data from database
      const res = await apiService.getProductDeliveryList(authToken);
      if (res.success && res.data?.response) {
        const respData = res.data.response;
        const list = respData.productDeliveryHistoryList ||
                     respData.deliveryProductHistoryList ||
                     respData.productDeliveryList ||
                     respData.deliveryList ||
                     respData.deliveryRescheduleHistoryList ||
                     [];
        if (Array.isArray(list)) {
          setDataList(list);
          await AsyncStorage.setItem('PRODUCT_HISTORY_DATA', JSON.stringify(list));
          setMessage('');
        } else if (!cached) {
          await loadFallbackMockItems();
          setMessage('');
        }
      } else if (!cached) {
        await loadFallbackMockItems();
        setMessage('');
      }
    } catch (e) {
      console.error('Error loading product history:', e);
      const cached = await AsyncStorage.getItem('PRODUCT_HISTORY_DATA');
      if (!cached) {
        await loadFallbackMockItems();
      }
      setMessage('');
    } finally {
      setLoading(false);
    }
  }, [authToken, loadFallbackMockItems]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Get processed list (Filtered & Sorted)
  const getProcessedList = () => {
    let list = [...dataList];

    // 1. Filtering
    if (activeFilter === 'pickup') {
      list = list.filter(
        (item) =>
          String(item.orderType || '').toUpperCase() === 'PICKUP' ||
          String(item.deliverySlot || '').toUpperCase().includes('PICKUP')
      );
    } else if (activeFilter === 'delivery') {
      list = list.filter(
        (item) =>
          String(item.orderType || '').toUpperCase() === 'DELIVERY' ||
          String(item.deliverySlot || '').toUpperCase().includes('DELIVERY')
      );
    } else if (activeFilter === 'insta') {
      list = list.filter(
        (item) =>
          String(item.orderType || '').toUpperCase() === 'INSTA' ||
          String(item.deliverySlot || '').toUpperCase().includes('INSTA')
      );
    }

    // 2. Sorting
    if (activeSort === 'name') {
      list.sort((a, b) => {
        const nameA = String(a.productName || a.milkType || '').toLowerCase();
        const nameB = String(b.productName || b.milkType || '').toLowerCase();
        return nameA.localeCompare(nameB);
      });
    } else if (activeSort === 'date') {
      list.sort((a, b) => {
        const dateA = String(a.date || '').toLowerCase();
        const dateB = String(b.date || '').toLowerCase();
        return dateA.localeCompare(dateB);
      });
    } else if (activeSort === 'order') {
      list.sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')));
    } else if (activeSort === 'insta') {
      list.sort((a, b) => {
        const isInstaA = String(a.orderType || '').toUpperCase() === 'INSTA';
        const isInstaB = String(b.orderType || '').toUpperCase() === 'INSTA';
        return isInstaA === isInstaB ? 0 : isInstaA ? -1 : 1;
      });
    }

    return list;
  };

  const processedList = getProcessedList();

  const getFilterText = () => {
    switch (activeFilter) {
      case 'pickup':
        return 'Pickup Orders';
      case 'delivery':
        return 'Delivery Orders';
      case 'insta':
        return 'Insta Delivery';
      default:
        return '';
    }
  };

  const renderCalendarPicker = () => {
    const viewYear = calendarViewDate.getFullYear();
    const viewMonthNum = calendarViewDate.getMonth();
    const firstDayIndex = new Date(viewYear, viewMonthNum, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonthNum + 1, 0).getDate();

    const days = [];
    // Padding for first day offset
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    // Days of the month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(viewYear, viewMonthNum, i));
    }

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const getHeaderSelectedText = () => {
      const d = calendarSelectedDate || new Date();
      const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      const dayName = weekdays[d.getDay()];
      const monthName = months[d.getMonth()];
      const dateNum = d.getDate();
      
      return `${dayName}, ${monthName} ${dateNum}`;
    };

    return (
      <Modal
        visible={calendarModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setCalendarModalVisible(false)}
      >
        <View style={styles.calendarModalOverlay}>
          <View style={styles.calendarBox}>
            {/* Header section (green) */}
            <View style={[styles.calendarHeader, { backgroundColor: ht.primary }]}>
              <Text style={styles.calendarHeaderSub}>Select date</Text>
              <View style={styles.calendarHeaderRow}>
                <Text style={styles.calendarHeaderTitle}>{getHeaderSelectedText()}</Text>
                <MaterialCommunityIcons name="pencil" size={20} color="#FFFFFF" />
              </View>
            </View>

            {/* Navigation / Month Row */}
            <View style={styles.calendarNavRow}>
              <View style={styles.calendarNavLeft}>
                <Text style={styles.calendarNavMonth}>{monthNames[viewMonthNum]} {viewYear}</Text>
                <MaterialCommunityIcons name="menu-down" size={18} color="#555" />
              </View>
              <View style={styles.calendarNavArrows}>
                <TouchableOpacity
                  onPress={() => {
                    const prevMonth = new Date(viewYear, viewMonthNum - 1, 1);
                    setCalendarViewDate(prevMonth);
                  }}
                  style={styles.calNavArrowBtn}
                >
                  <Ionicons name="chevron-back" size={20} color="#555" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    const nextMonth = new Date(viewYear, viewMonthNum + 1, 1);
                    setCalendarViewDate(nextMonth);
                  }}
                  style={styles.calNavArrowBtn}
                >
                  <Ionicons name="chevron-forward" size={20} color="#555" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Calendar Grid */}
            <View style={styles.calendarGrid}>
              {/* Days of Week */}
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, i) => (
                <Text key={`wd-${wd}-${i}`} style={styles.calendarWeekdayText}>{wd}</Text>
              ))}

              {/* Days Grid */}
              {days.map((day, idx) => {
                if (!day) {
                  return <View key={`empty-${idx}`} style={styles.calendarDayCellEmpty} />;
                }

                const dayNum = day.getDate();
                const isSelected = calendarSelectedDate && 
                  calendarSelectedDate.getDate() === dayNum &&
                  calendarSelectedDate.getMonth() === viewMonthNum &&
                  calendarSelectedDate.getFullYear() === viewYear;

                const today = new Date();
                const isToday = today.getDate() === dayNum &&
                  today.getMonth() === viewMonthNum &&
                  today.getFullYear() === viewYear;

                return (
                  <TouchableOpacity
                    key={`day-${dayNum}`}
                    onPress={() => setCalendarSelectedDate(day)}
                    style={[
                      styles.calendarDayCell,
                      isSelected && [styles.calendarDayCellSelected, { backgroundColor: ht.primary }]
                    ]}
                  >
                    <View style={isToday && !isSelected ? styles.calendarDayCellToday : null}>
                      <Text style={[
                        styles.calendarDayText,
                        isSelected && styles.calendarDayTextSelected,
                        isToday && !isSelected && styles.calendarDayTextToday
                      ]}>
                        {dayNum}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Bottom Actions */}
            <View style={styles.calendarActionsRow}>
              <TouchableOpacity onPress={() => setCalendarModalVisible(false)} style={styles.calendarActionBtn}>
                <Text style={[styles.calendarActionText, { color: ht.primary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (calendarSelectedDate) {
                    const d = String(calendarSelectedDate.getDate()).padStart(2, '0');
                    const m = String(calendarSelectedDate.getMonth() + 1).padStart(2, '0');
                    const y = calendarSelectedDate.getFullYear();
                    setRescheduleDate(`${d}-${m}-${y}`);
                  }
                  setCalendarModalVisible(false);
                }}
                style={styles.calendarActionBtn}
              >
                <Text style={[styles.calendarActionText, { color: ht.primary }]}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: ht.pageBg }]}>

      {/* Filter Info Bar */}
      {activeFilter !== 'all' && (
        <View style={styles.filterBar}>
          <View style={styles.filterInfo}>
            <Ionicons name="funnel" size={14} color={ht.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.filterText, { color: ht.primary }]}>
              Filtered: {getFilterText()}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setActiveFilter('all')}>
            <Text style={[styles.clearText, { color: ht.primary }]}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Table Headers */}
      <View style={[styles.tableHeader, { backgroundColor: ht.primary }]}>
        <Text style={[styles.headerCell, { flex: 1.5 }]}>Date & Slot</Text>
        <Text style={[styles.headerCell, { flex: 2 }]}>Product</Text>
        <Text style={styles.headerCell}>Qty</Text>
        <Text style={styles.headerCell}>Edit/Cancel</Text>
      </View>

      {/* Table Rows */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={ht.primary} />
        </View>
      ) : processedList.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>{message}</Text>
        </View>
      ) : (
        <FlatList
          data={processedList}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => {
                setSelectedDetailItem(item);
                setDetailModalVisible(true);
              }}
              activeOpacity={0.8}
              style={styles.tableRow}
            >
              <View style={[styles.rowCell, { flex: 1.5, alignItems: 'flex-start' }]}>
                <Text style={styles.rowText}>{item.rescheduleDate || item.orderDate || item.date || '—'}</Text>
                <Text style={styles.subRowText}>{item.deliverySlot || '—'}</Text>
              </View>
              <View style={[styles.rowCell, { flex: 2, alignItems: 'flex-start' }]}>
                <Text style={styles.rowText}>{item.productName || item.milkType || '—'}</Text>
                <Text style={styles.subRowText}>
                  {item.productNetWeight || '500'}{item.productMetric || 'ml'}
                </Text>
              </View>
              <Text style={styles.rowCell}>{item.quantity || '0'}</Text>
              {((String(item.orderType || '').toUpperCase().includes('SCHEDULE')) || 
                (String(item.orderType || '').toUpperCase().includes('MULTI')) || 
                (String(item.orderType || '').toUpperCase().includes('DELIVERY'))) && 
                isFutureDateOrToday(item.rescheduleDate || item.orderDate || item.date) ? (
                <TouchableOpacity
                  style={[styles.rowCell, styles.actionLink]}
                  onPress={(e) => {
                    e.stopPropagation();
                    setSelectedActionItem(item);
                    setActionModalVisible(true);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.actionLinkText}>Action</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.rowCell}>-</Text>
              )}
            </TouchableOpacity>
          )}
        />
      )}

      {/* Filter Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={filterModalVisible}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.dismissOverlay} onPress={() => setFilterModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.dragHandle} />
            <Text style={styles.modalTitle}>Filter Orders</Text>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('all');
                setFilterModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialCommunityIcons name="infinity" size={24} color={activeFilter === 'all' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeFilter === 'all' && { color: ht.primary, fontWeight: '700' }]}>
                All Orders
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('pickup');
                setFilterModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialCommunityIcons name="store-outline" size={24} color={activeFilter === 'pickup' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeFilter === 'pickup' && { color: ht.primary, fontWeight: '700' }]}>
                Pickup Orders
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('delivery');
                setFilterModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialCommunityIcons name="truck-delivery-outline" size={24} color={activeFilter === 'delivery' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeFilter === 'delivery' && { color: ht.primary, fontWeight: '700' }]}>
                Delivery Orders
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('insta');
                setFilterModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialCommunityIcons name="flash-outline" size={24} color={activeFilter === 'insta' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeFilter === 'insta' && { color: ht.primary, fontWeight: '700' }]}>
                Insta Delivery
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Sort Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={sortModalVisible}
        onRequestClose={() => setSortModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.dismissOverlay} onPress={() => setSortModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.dragHandle} />
            <Text style={styles.modalTitle}>Sort Orders</Text>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('all');
                setSortModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialCommunityIcons name="eye-outline" size={24} color={activeSort === 'all' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeSort === 'all' && { color: ht.primary, fontWeight: '700' }]}>
                Show to All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('order');
                setSortModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialCommunityIcons name="sort-variant" size={24} color={activeSort === 'order' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeSort === 'order' && { color: ht.primary, fontWeight: '700' }]}>
                Sort by Order
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('name');
                setSortModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialIcons name="sort-by-alpha" size={24} color={activeSort === 'name' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeSort === 'name' && { color: ht.primary, fontWeight: '700' }]}>
                Sort by Name
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('date');
                setSortModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialCommunityIcons name="calendar-outline" size={24} color={activeSort === 'date' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeSort === 'date' && { color: ht.primary, fontWeight: '700' }]}>
                Sort by Date
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('insta');
                setSortModalVisible(false);
              }}
              style={styles.modalOption}
            >
              <MaterialCommunityIcons name="flash-outline" size={24} color={activeSort === 'insta' ? ht.primary : '#424242'} />
              <Text style={[styles.optionText, activeSort === 'insta' && { color: ht.primary, fontWeight: '700' }]}>
                Sort by Insta
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Order Details Modal */}
      <Modal
        visible={detailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.dismissOverlay} onPress={() => setDetailModalVisible(false)} />
          <View style={styles.detailSheet}>
            <View style={styles.dragHandle} />
            <View style={styles.detailHeader}>
              <Text style={styles.detailTitle}>Order Details</Text>
              {selectedDetailItem && (
                <View style={[
                  styles.detailBadge,
                  { backgroundColor: String(selectedDetailItem.deliveryStatus || selectedDetailItem.status).toUpperCase() === 'DELIVERED' ? '#4CAF50' : '#FFC107' }
                ]}>
                  <Text style={styles.detailBadgeText}>
                    {String(selectedDetailItem.deliveryStatus || selectedDetailItem.status || 'NOT DELIVERED').toUpperCase()}
                  </Text>
                </View>
              )}
            </View>

            {selectedDetailItem && (
              <View style={styles.detailBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Order Date</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>{selectedDetailItem.orderDate || selectedDetailItem.date || '—'}</Text>
                </View>

                {selectedDetailItem.rescheduleDate ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Reschedule Date</Text>
                    <Text style={styles.detailColon}>:</Text>
                    <Text style={styles.detailValue}>{selectedDetailItem.rescheduleDate}</Text>
                  </View>
                ) : null}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Delivery Slot</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>{selectedDetailItem.deliverySlot || '—'}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Product</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>
                    {selectedDetailItem.productName || selectedDetailItem.milkType || '—'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Weight</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>
                    {selectedDetailItem.productNetWeight || '500'}{selectedDetailItem.productMetric || 'ml'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Quantity</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>{selectedDetailItem.quantity || '0'}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Payment Type</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>{selectedDetailItem.paymentType || '—'}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>
                    {selectedDetailItem.deliveryStatus || selectedDetailItem.status || 'NOT DELIVERED'}
                  </Text>
                </View>

                {/* Delete button */}
                <TouchableOpacity
                  onPress={() => handleDeleteOrder(selectedDetailItem)}
                  style={styles.deleteBtn}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Action Options Modal */}
      <Modal
        visible={actionModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setActionModalVisible(false)}
      >
        <View style={styles.actionOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFillObject} onPress={() => setActionModalVisible(false)} />
          <View style={styles.actionDialog}>
            <Text style={styles.actionTitle}>Order Options</Text>
            <Text style={styles.actionSubtitle}>If you want to cancel or reschedule?</Text>
            
            <View style={styles.actionButtonsContainer}>
              <TouchableOpacity 
                style={styles.actionBtnTextWrap} 
                onPress={() => setActionModalVisible(false)}
              >
                <Text style={[styles.actionOptionText, { color: ht.primary }]}>Exit</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.actionBtnTextWrap} 
                onPress={() => handleActionSelect('reschedule')}
              >
                <Text style={[styles.actionOptionText, { color: ht.primary }]}>Reschedule</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.actionBtnTextWrap} 
                onPress={() => handleActionSelect('cancel')}
              >
                <Text style={[styles.actionOptionText, { color: ht.primary }]}>Cancel Order</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Reschedule Your Order Modal */}
      <Modal
        visible={rescheduleModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setRescheduleModalVisible(false)}
      >
        <View style={styles.rescheduleOverlay}>
          <TouchableOpacity style={styles.dismissOverlay} onPress={() => setRescheduleModalVisible(false)} />
          <View style={styles.rescheduleSheet}>
            <View style={styles.detailDragHandle} />
            <Text style={styles.rescheduleTitle}>Reschedule Your Order</Text>

            <View style={styles.rescheduleForm}>
              {/* Order Date Display */}
              <View style={styles.orderDateCard}>
                <Ionicons name="calendar-outline" size={24} color="#4CAF50" style={{ marginRight: 12 }} />
                <Text style={styles.orderDateLabel}>
                  Order Date: {selectedActionItem?.orderDate || selectedActionItem?.date || '—'}
                </Text>
              </View>

              {/* Reschedule To Date picker trigger */}
              <TouchableOpacity
                onPress={() => setCalendarModalVisible(true)}
                style={styles.rescheduleDatePickerCard}
                activeOpacity={0.7}
              >
                <Ionicons name="calendar" size={24} color="#4CAF50" style={{ marginRight: 12 }} />
                <Text style={[
                  styles.rescheduleDatePickerText,
                  rescheduleDate ? { color: '#333333', fontWeight: 'bold' } : { color: '#4CAF50' }
                ]}>
                  {rescheduleDate ? `Reschedule To: ${rescheduleDate}` : 'Reschedule To Date'}
                </Text>
              </TouchableOpacity>

              {/* Reason for Reschedule Input */}
              <TextInput
                value={rescheduleReason}
                onChangeText={setRescheduleReason}
                placeholder="Reason for Reschedule"
                placeholderTextColor="#999999"
                multiline
                numberOfLines={3}
                style={styles.rescheduleReasonInput}
              />
            </View>

            {/* Bottom Actions */}
            <View style={styles.rescheduleActionsRow}>
              <TouchableOpacity
                onPress={() => setRescheduleModalVisible(false)}
                style={[styles.rescheduleActionBtn, styles.rescheduleCancelBtn]}
                activeOpacity={0.8}
              >
                <Text style={styles.rescheduleActionBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleRescheduleSubmit}
                disabled={!rescheduleDate}
                style={[
                  styles.rescheduleActionBtn,
                  rescheduleDate ? styles.rescheduleConfirmBtnActive : styles.rescheduleConfirmBtnDisabled
                ]}
                activeOpacity={0.8}
              >
                <Text style={[
                  styles.rescheduleActionBtnText,
                  rescheduleDate ? { color: '#FFFFFF' } : { color: '#888888' }
                ]}>
                  Reschedule
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {renderCalendarPicker()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    gap: 16,
  },
  actionBtn: {
    padding: 4,
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E53935', // Red dot badge
  },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#E8F5E9', // Light green background
    borderBottomWidth: 1,
    borderBottomColor: '#C8E6C9',
    alignItems: 'center',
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
    fontWeight: '700',
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  headerCell: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    backgroundColor: '#F57C00', // Gold/mustard yellow row background
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  rowCell: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
  },
  rowText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  subRowText: {
    color: '#FFE082', // Light yellow text for detail slots
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  loadingContainer: {
    padding: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: '#616161',
    fontWeight: '500',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    paddingBottom: 24,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#BDBDBD',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#212121',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    paddingHorizontal: 8,
  },
  optionText: {
    fontSize: 15,
    color: '#424242',
    marginLeft: 16,
    fontWeight: '500',
  },
  detailSheet: {
    backgroundColor: '#FAF9F5', // Creamy color matching the screenshot
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  detailDragHandle: {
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
    width: 100,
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
  deleteBtn: {
    backgroundColor: '#D32F2F',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  deleteBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionLink: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionLinkText: {
    color: '#FFD54F',
    fontSize: 14,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  actionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionDialog: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  actionSubtitle: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 20,
  },
  actionButtonsContainer: {
    alignItems: 'flex-end',
    gap: 16,
  },
  actionBtnTextWrap: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  actionOptionText: {
    fontSize: 15,
    fontWeight: '600',
  },
  rescheduleOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  rescheduleSheet: {
    backgroundColor: '#FAF9F5', // Creamy background matching screenshot
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  rescheduleTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 20,
  },
  rescheduleForm: {
    gap: 16,
    marginBottom: 24,
  },
  orderDateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD', // Light blue-green tint container
    borderWidth: 1,
    borderColor: '#BBDEFB',
    borderRadius: 12,
    padding: 16,
  },
  orderDateLabel: {
    fontSize: 16,
    color: '#0D47A1',
    fontWeight: '600',
  },
  rescheduleDatePickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C8E6C9', // Light green border
    borderRadius: 12,
    padding: 16,
  },
  rescheduleDatePickerText: {
    fontSize: 16,
  },
  rescheduleReasonInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 14,
    height: 100,
    fontSize: 15,
    color: '#333333',
    textAlignVertical: 'top',
  },
  rescheduleActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  rescheduleActionBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rescheduleCancelBtn: {
    backgroundColor: '#FF5252', // Red color matching Screenshot 2
  },
  rescheduleConfirmBtnDisabled: {
    backgroundColor: '#E0E0E0', // Disabled grey
  },
  rescheduleConfirmBtnActive: {
    backgroundColor: '#C5A830', // Mustard yellow/gold matching Screenshot 2 Reschedule button active state
  },
  rescheduleActionBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  // Calendar Modal styles
  calendarModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calendarBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    width: '90%',
    maxWidth: 340,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  calendarHeader: {
    padding: 20,
  },
  calendarHeaderSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  calendarHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  calendarHeaderTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  calendarNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  calendarNavLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calendarNavMonth: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#424242',
  },
  calendarNavArrows: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calNavArrowBtn: {
    padding: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    paddingBottom: 16,
  },
  calendarWeekdayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#757575',
    marginVertical: 6,
  },
  calendarDayCellEmpty: {
    width: '14.28%',
    height: 36,
  },
  calendarDayCell: {
    width: '14.28%',
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 4,
  },
  calendarDayCellSelected: {
    borderRadius: 18,
  },
  calendarDayCellToday: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E53935', // Red border for today
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarDayText: {
    fontSize: 14,
    color: '#212121',
  },
  calendarDayTextSelected: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  calendarDayTextToday: {
    color: '#E53935',
    fontWeight: 'bold',
  },
  calendarActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    gap: 16,
  },
  calendarActionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  calendarActionText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
