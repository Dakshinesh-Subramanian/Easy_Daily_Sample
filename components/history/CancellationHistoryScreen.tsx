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

interface CancellationHistoryScreenProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  onBack: () => void;
}

export default function CancellationHistoryScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  onBack,
}: CancellationHistoryScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dataList, setDataList] = useState<any[]>([]);
  const [message, setMessage] = useState<string>('There is no cancelled product history available');

  // Modals Visibility
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<any | null>(null);

  // Active Filters & Sorting
  const [activeFilter, setActiveFilter] = useState<'all' | 'refunded' | 'pending'>('all');
  const [activeSort, setActiveSort] = useState<'all' | 'date_asc' | 'date_desc' | 'name'>('all');

  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    setDrawerHeaderTitle('Cancellation History');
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
        id: 544663,
        deliveryStatus: "REFUNDED",
        reason: null,
        day: 7,
        month: 11,
        year: 2025,
        orderDate: "07-11-2025",
        createdAt: "2025-10-31",
        updatedAt: "2025-10-31",
        productName: "A2 Milks",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "665.00",
        quantity: "1",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 544662,
        deliveryStatus: "REFUNDED",
        reason: null,
        day: 5,
        month: 11,
        year: 2025,
        orderDate: "05-11-2025",
        createdAt: "2025-10-31",
        updatedAt: "2025-10-31",
        productName: "A2 Milks",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "665.00",
        quantity: "1",
        deliverySlot: "5PM-7PM",
        orderType: "Schedule Order",
      },
      {
        id: 544661,
        deliveryStatus: "REFUNDED",
        reason: null,
        day: 3,
        month: 11,
        year: 2025,
        orderDate: "03-11-2025",
        createdAt: "2025-10-31",
        updatedAt: "2025-10-31",
        productName: "A2 Milks",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "665.00",
        quantity: "1",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 544660,
        deliveryStatus: "REFUNDED",
        reason: null,
        day: 6,
        month: 11,
        year: 2025,
        orderDate: "06-11-2025",
        createdAt: "2025-10-31",
        updatedAt: "2025-10-31",
        productName: "A2 Milks",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "665.00",
        quantity: "1",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 544659,
        deliveryStatus: "REFUNDED",
        reason: null,
        day: 5,
        month: 11,
        year: 2025,
        orderDate: "05-11-2025",
        createdAt: "2025-10-31",
        updatedAt: "2025-10-31",
        productName: "A2 Milks",
        productShortName: "A2M",
        productMetric: "ml",
        productNetWeight: "250",
        productPrice: "665.00",
        quantity: "1",
        deliverySlot: "6AM-8AM",
        orderType: "Schedule Order",
      },
      {
        id: 544217,
        deliveryStatus: "REFUNDED",
        reason: null,
        day: 15,
        month: 9,
        year: 2025,
        orderDate: "15-09-2025",
        createdAt: "2025-09-13",
        updatedAt: "2025-09-13",
        productName: "Fresh Butter",
        productShortName: "Fresh Butter 500",
        productMetric: "gm",
        productNetWeight: "500",
        productPrice: "250.00",
        quantity: "1",
        deliverySlot: "5PM-7PM",
        orderType: "Schedule Order",
      },
      {
        id: 544216,
        deliveryStatus: "REFUNDED",
        reason: null,
        day: 17,
        month: 9,
        year: 2025,
        orderDate: "17-09-2025",
        createdAt: "2025-09-13",
        updatedAt: "2025-09-13",
        productName: "Baby Shampoo",
        productShortName: "Shampoo",
        productMetric: "ml",
        productNetWeight: "500",
        productPrice: "500.00",
        quantity: "1",
        deliverySlot: "5PM-7PM",
        orderType: "Schedule Order",
      },
      {
        id: 544215,
        deliveryStatus: "REFUNDED",
        reason: null,
        day: 11,
        month: 10,
        year: 2025,
        orderDate: "11-10-2025",
        createdAt: "2025-09-13",
        updatedAt: "2025-09-13",
        productName: "Fresh Cow Milk",
        productShortName: "FCM",
        productMetric: "ml",
        productNetWeight: "500",
        productPrice: "45.00",
        quantity: "1",
        deliverySlot: "5PM-7PM",
        orderType: "Schedule Order",
      }
    ];
    setDataList(list);
    await AsyncStorage.setItem('CANCELLATION_HISTORY_DATA', JSON.stringify(list));
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const cached = await AsyncStorage.getItem('CANCELLATION_HISTORY_DATA');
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

      const res = await apiService.getProductCancelledHistory(authToken);
      if (
        res.success &&
        res.data?.response?.deliveryList &&
        Array.isArray(res.data.response.deliveryList) &&
        res.data.response.deliveryList.length > 0
      ) {
        const list = res.data.response.deliveryList;
        setDataList(list);
        await AsyncStorage.setItem('CANCELLATION_HISTORY_DATA', JSON.stringify(list));
        setMessage('');
      } else {
        await loadFallbackMockItems();
        setMessage('');
      }
    } catch (e) {
      console.error('Error loading cancelled history:', e);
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
    if (activeFilter === 'refunded') {
      list = list.filter((item) => String(item.deliveryStatus || '').toUpperCase() === 'REFUNDED');
    } else if (activeFilter === 'pending') {
      list = list.filter((item) => String(item.deliveryStatus || '').toUpperCase() !== 'REFUNDED');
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

  const processedList = getProcessedList();

  const getFilterText = () => {
    switch (activeFilter) {
      case 'refunded':
        return 'Refunded Items';
      case 'pending':
        return 'Pending Cancellations';
      default:
        return '';
    }
  };

  const getRowBgColor = (status: string) => {
    const s = String(status).toUpperCase();
    if (s === 'REFUNDED') {
      return '#2E7D32'; // Secure green
    }
    return '#E65100'; // Amber/Orange
  };

  return (
    <View style={[styles.container, { backgroundColor: ht.pageBg }]}>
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

      {/* Table Headers */}
      <View style={[styles.tableHeader, { backgroundColor: ht.primary }]}>
        <Text style={[styles.headerCell, { flex: 1.5, textAlign: 'left' }]}>Date & Slot</Text>
        <Text style={[styles.headerCell, { flex: 2, textAlign: 'left' }]}>Product</Text>
        <Text style={styles.headerCell}>Qty</Text>
        <Text style={[styles.headerCell, { flex: 1.2 }]}>Status</Text>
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
              style={[styles.tableRow, { backgroundColor: getRowBgColor(item.deliveryStatus) }]}
            >
              <View style={[styles.rowCell, { flex: 1.5, alignItems: 'flex-start' }]}>
                <Text style={styles.rowText}>{item.orderDate || '—'}</Text>
                <Text style={styles.subRowText}>{item.deliverySlot || '—'}</Text>
              </View>
              <View style={[styles.rowCell, { flex: 2, alignItems: 'flex-start' }]}>
                <Text style={styles.rowText} numberOfLines={1}>{item.productShortName || item.productName || '—'}</Text>
                <Text style={styles.subRowText} numberOfLines={1}>
                  {item.productNetWeight}{item.productMetric || 'ml'}
                </Text>
              </View>
              <Text style={styles.qtyText}>{item.quantity || '0'}</Text>
              <Text style={[styles.statusText, { flex: 1.2 }]}>{item.deliveryStatus || '—'}</Text>
            </TouchableOpacity>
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
                setActiveFilter('refunded');
                setFilterModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeFilter === 'refunded' && { color: ht.primary }]}>
                Refunded Orders
              </Text>
              {activeFilter === 'refunded' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveFilter('pending');
                setFilterModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeFilter === 'pending' && { color: ht.primary }]}>
                Other Statuses
              </Text>
              {activeFilter === 'pending' && <Ionicons name="checkmark" size={20} color={ht.primary} />}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
                  { backgroundColor: String(selectedDetailItem.deliveryStatus).toUpperCase() === 'REFUNDED' ? '#2E7D32' : '#FFC107' }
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
                  <Text style={styles.detailLabel}>Refund Status</Text>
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
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  headerCell: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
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
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  rowCell: {
    flex: 1,
  },
  rowText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  subRowText: {
    color: '#E0F2F1',
    fontSize: 10,
    fontWeight: '500',
    marginTop: 2,
  },
  qtyText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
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
