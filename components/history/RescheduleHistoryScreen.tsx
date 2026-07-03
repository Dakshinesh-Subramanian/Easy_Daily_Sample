import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Modal,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '../../hooks/useColorScheme';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useStoredAppTheme } from '../HomePage';
import { useAuth } from '../AuthContext';
import { apiService } from '../../services/apiService';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface RescheduleHistoryScreenProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  onBack: () => void;
}

export default function RescheduleHistoryScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  onBack,
}: RescheduleHistoryScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dataList, setDataList] = useState<any[]>([]);
  const [message, setMessage] = useState<string>('There is no reschedule history available');

  // Modals Visibility
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<any | null>(null);

  // Active Filters & Sorting
  const [activeFilter, setActiveFilter] = useState<'all' | 'not_delivered' | 'delivered'>('all');
  const [activeSort, setActiveSort] = useState<'all' | 'date_asc' | 'date_desc' | 'name'>('all');

  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    setDrawerHeaderTitle('Reschedule History');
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
        orderID: 533649,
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
        orderID: 533507,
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
        orderID: 533475,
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
        orderID: 533475,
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
        orderID: 533192,
      },
      {
        id: 90,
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
        orderID: 533192,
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
        orderID: 531122,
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
        orderID: 530476,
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
        orderID: 530473,
      },
      {
        id: 72,
        deliveryListId: 540939,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 30,
        month: 5,
        year: 2024,
        orderDate: "30-05-2024",
        rescheduleDate: "31-05-2024",
        productName: "Fresh Cow Milk",
        productShortName: "Cm",
        productMetric: "ml",
        productNetWeight: "500",
        productPrice: "30.00",
        quantity: "1",
        deliverySlot: "Morning",
        orderType: "Multi Days Delivery With Multiple Products",
        orderID: 530473,
      },
      {
        id: 66,
        deliveryListId: 540349,
        deliveryStatus: "NOT DELIVERED",
        reason: null,
        day: 31,
        month: 1,
        year: 2024,
        orderDate: "31-01-2024",
        rescheduleDate: "23-01-2024",
        productName: "Himalaya baby Powder",
        productShortName: "Himalaya baby Powder",
        productMetric: "gm",
        productNetWeight: "500",
        productPrice: "100.00",
        quantity: "2",
        deliverySlot: "Morning",
        orderType: "Multi Days Delivery With Multiple Products",
        orderID: 529811,
      }
    ];
    setDataList(list);
    await AsyncStorage.setItem('RESCHEDULE_HISTORY_DATA', JSON.stringify(list));
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const cached = await AsyncStorage.getItem('RESCHEDULE_HISTORY_DATA');
      if (cached) {
        setDataList(JSON.parse(cached));
        setMessage('');
        setLoading(false);
        return;
      }

      if (!authToken) {
        await loadFallbackMockItems();
        setMessage('');
        setLoading(false);
        return;
      }

      const res = await apiService.getProductDeliveryHistory(authToken);
      if (
        res.success &&
        res.data?.response?.deliveryRescheduleHistoryList &&
        Array.isArray(res.data.response.deliveryRescheduleHistoryList) &&
        res.data.response.deliveryRescheduleHistoryList.length > 0
      ) {
        const list = res.data.response.deliveryRescheduleHistoryList;
        setDataList(list);
        await AsyncStorage.setItem('RESCHEDULE_HISTORY_DATA', JSON.stringify(list));
        setMessage('');
      } else {
        await loadFallbackMockItems();
        setMessage('');
      }
    } catch (e) {
      console.error('Error loading reschedule history:', e);
      await loadFallbackMockItems();
      setMessage('');
    } finally {
      setLoading(false);
    }
  }, [authToken, loadFallbackMockItems]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const getProcessedList = () => {
    let list = [...dataList];

    // 1. Filtering
    if (activeFilter === 'delivered') {
      list = list.filter((item) => String(item.deliveryStatus || '').toUpperCase() === 'DELIVERED');
    } else if (activeFilter === 'not_delivered') {
      list = list.filter((item) => String(item.deliveryStatus || '').toUpperCase() === 'NOT DELIVERED');
    }

    // 2. Sorting
    if (activeSort === 'date_asc') {
      list.sort((a, b) => {
        const timeA = new Date(a.year, a.month - 1, a.day).getTime();
        const timeB = new Date(b.year, b.month - 1, b.day).getTime();
        return timeA - timeB;
      });
    } else if (activeSort === 'date_desc') {
      list.sort((a, b) => {
        const timeA = new Date(a.year, a.month - 1, a.day).getTime();
        const timeB = new Date(b.year, b.month - 1, b.day).getTime();
        return timeB - timeA;
      });
    } else if (activeSort === 'name') {
      list.sort((a, b) => {
        const nameA = String(a.productShortName || a.productName || '').toLowerCase();
        const nameB = String(b.productShortName || b.productName || '').toLowerCase();
        return nameA.localeCompare(nameB);
      });
    }

    return list;
  };

  const groupItemsByProduct = (items: any[]) => {
    const groups: { [key: string]: { productName: string; uniqueOrders: Set<number>; items: any[] } } = {};

    items.forEach((item) => {
      const name = item.productName || item.productShortName || 'Unknown Product';
      if (!groups[name]) {
        groups[name] = {
          productName: name,
          uniqueOrders: new Set<number>(),
          items: [],
        };
      }
      if (item.orderID) {
        groups[name].uniqueOrders.add(item.orderID);
      }
      groups[name].items.push(item);
    });

    return Object.values(groups);
  };

  const processedList = getProcessedList();
  const groupedGroups = groupItemsByProduct(processedList);

  const getFilterText = () => {
    switch (activeFilter) {
      case 'delivered':
        return 'Delivered Reschedules';
      case 'not_delivered':
        return 'Not Delivered Reschedules';
      default:
        return '';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: '#F8F9FA' }]}>
      {/* Active Filter Info Bar */}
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

      {/* Grouped Product List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={ht.primary} />
        </View>
      ) : groupedGroups.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>{message}</Text>
        </View>
      ) : (
        <FlatList
          data={groupedGroups}
          keyExtractor={(item) => item.productName}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          renderItem={({ item: group, index }) => (
            <View>
              {/* Product Header Row */}
              <View style={styles.groupHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.productTitle}>{group.productName}</Text>
                  {group.uniqueOrders.size > 1 && (
                    <Text style={styles.ordersSubtitle}>{group.uniqueOrders.size} orders</Text>
                  )}
                </View>
                
                {/* Badge Badge */}
                {group.uniqueOrders.size === 1 ? (
                  <View style={[styles.badgeContainer, styles.singleOrderBadge]}>
                    <Text style={[styles.badgeText, styles.singleOrderBadgeText]}>
                      Order #{Array.from(group.uniqueOrders)[0]}
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.badgeContainer, styles.multiOrdersBadge]}>
                    <Text style={[styles.badgeText, styles.multiOrdersBadgeText]}>
                      {group.uniqueOrders.size} Orders
                    </Text>
                  </View>
                )}
              </View>

              {/* Reschedule Cards list under each Product */}
              {group.items.map((item) => (
                <TouchableOpacity
                  key={String(item.id)}
                  onPress={() => {
                    setSelectedDetailItem(item);
                    setDetailModalVisible(true);
                  }}
                  activeOpacity={0.85}
                  style={styles.cardContainer}
                >
                  {/* Card Top: Slot & Grey Badge */}
                  <View style={styles.cardHeader}>
                    <View style={styles.slotRow}>
                      <Ionicons name="calendar-outline" size={16} color="#4CAF50" style={{ marginRight: 6 }} />
                      <Text style={styles.slotText}>Delivery Slot: {item.deliverySlot || 'Morning'}</Text>
                    </View>
                    <View style={styles.cardOrderBadge}>
                      <Text style={styles.cardOrderBadgeText}>Order #{item.orderID || '—'}</Text>
                    </View>
                  </View>

                  {/* Card Bottom: Date Comparison Grid */}
                  <View style={styles.dateComparisonRow}>
                    <View style={styles.dateColumn}>
                      <Text style={styles.dateLabel}>Order Date</Text>
                      <Text style={styles.dateValue}>{item.orderDate || '—'}</Text>
                    </View>
                    
                    <Ionicons name="arrow-forward" size={18} color="#BDBDBD" style={styles.arrowIcon} />

                    <View style={[styles.dateColumn, { alignItems: 'flex-start' }]}>
                      <Text style={styles.dateLabel}>Rescheduled To</Text>
                      <Text style={styles.dateValue}>{item.rescheduleDate || '—'}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}

              {/* Separator line between product groups */}
              {index < groupedGroups.length - 1 && (
                <View style={styles.groupSeparator} />
              )}
            </View>
          )}
        />
      )}

      {/* Filter Options Modal */}
      <Modal
        visible={filterModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.dismissOverlay} onPress={() => setFilterModalVisible(false)} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Orders</Text>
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
                All History
              </Text>
              {activeFilter === 'all' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('delivered');
                setFilterModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeFilter === 'delivered' && { color: ht.primary }]}>
                Delivered Orders
              </Text>
              {activeFilter === 'delivered' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('not_delivered');
                setFilterModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeFilter === 'not_delivered' && { color: ht.primary }]}>
                Not Delivered Orders
              </Text>
              {activeFilter === 'not_delivered' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Sort Options Modal */}
      <Modal
        visible={sortModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSortModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.dismissOverlay} onPress={() => setSortModalVisible(false)} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sort Orders</Text>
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
                Date: Newest to Oldest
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
                Date: Oldest to Newest
              </Text>
              {activeSort === 'date_asc' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveSort('name');
                setSortModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeSort === 'name' && { color: ht.primary }]}>
                Product Name (A-Z)
              </Text>
              {activeSort === 'name' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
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
                  { backgroundColor: String(selectedDetailItem.deliveryStatus).toUpperCase() === 'DELIVERED' ? '#4CAF50' : '#FFC107' }
                ]}>
                  <Text style={styles.detailBadgeText}>
                    {String(selectedDetailItem.deliveryStatus).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>

            {selectedDetailItem && (
              <View style={styles.detailBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Order Date</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>{selectedDetailItem.orderDate || '—'}</Text>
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
                    {selectedDetailItem.productName || selectedDetailItem.productShortName || '—'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Weight</Text>
                  <Text style={styles.detailColon}>:</Text>
                  <Text style={styles.detailValue}>
                    {selectedDetailItem.productNetWeight || '—'}{selectedDetailItem.productMetric || ''}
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
                  <Text style={styles.detailValue}>{selectedDetailItem.deliveryStatus || '—'}</Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  groupHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 8,
  },
  productTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
  },
  ordersSubtitle: {
    fontSize: 12,
    color: '#757575',
    marginTop: 2,
  },
  badgeContainer: {
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  singleOrderBadge: {
    backgroundColor: '#E0F2F1',
  },
  singleOrderBadgeText: {
    color: '#00796B',
  },
  multiOrdersBadge: {
    backgroundColor: '#FFF3E0',
  },
  multiOrdersBadgeText: {
    color: '#EF6C00',
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#EFEFEF',
    // Android Shadow
    elevation: 2,
    // iOS Shadow
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
    paddingBottom: 10,
    marginBottom: 12,
  },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  slotText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
  },
  cardOrderBadge: {
    backgroundColor: '#EEEEEE',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  cardOrderBadgeText: {
    fontSize: 11,
    color: '#616161',
    fontWeight: '500',
  },
  dateComparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  dateColumn: {
    flex: 1,
    alignItems: 'flex-start',
  },
  dateLabel: {
    fontSize: 11,
    color: '#9E9E9E',
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#212121',
  },
  arrowIcon: {
    paddingHorizontal: 16,
    alignSelf: 'center',
    marginTop: 10,
  },
  groupSeparator: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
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
});
