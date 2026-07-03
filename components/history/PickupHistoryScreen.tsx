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

interface PickupHistoryScreenProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  onBack: () => void;
}

export default function PickupHistoryScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  onBack,
}: PickupHistoryScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dataList, setDataList] = useState<any[]>([]);
  const [message, setMessage] = useState<string>('There is no product pickup history available');

  // Modals Visibility
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<any | null>(null);

  // Active Filters & Sorting
  const [activeFilter, setActiveFilter] = useState<'all' | 'delivered' | 'not_delivered'>('all');
  const [activeSort, setActiveSort] = useState<'all' | 'date_asc' | 'date_desc' | 'name'>('all');

  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    setDrawerHeaderTitle('Pickup History');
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

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const cached = await AsyncStorage.getItem('PICKUP_HISTORY_DATA');
      if (cached) {
        setDataList(JSON.parse(cached));
        setMessage('');
        setLoading(false);
        return;
      }

      if (!authToken) {
        setDataList([]);
        setMessage('There is no product pickup history available');
        setLoading(false);
        return;
      }

      const res = await apiService.getProductPickupHistory(authToken);
      if (
        res.success &&
        res.data?.response?.deliveryList &&
        Array.isArray(res.data.response.deliveryList) &&
        res.data.response.deliveryList.length > 0
      ) {
        const list = res.data.response.deliveryList;
        setDataList(list);
        await AsyncStorage.setItem('PICKUP_HISTORY_DATA', JSON.stringify(list));
        setMessage('');
      } else {
        setDataList([]);
        await AsyncStorage.setItem('PICKUP_HISTORY_DATA', JSON.stringify([]));
        setMessage(res.data?.message || res.message || 'There is no product pickup history available');
      }
    } catch (e) {
      console.error('Error loading pickup history:', e);
      setDataList([]);
      setMessage('There is no product pickup history available');
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Process list filtering & sorting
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

  const processedList = getProcessedList();

  const getFilterText = () => {
    switch (activeFilter) {
      case 'delivered':
        return 'Delivered Pickups';
      case 'not_delivered':
        return 'Not Delivered Pickups';
      default:
        return '';
    }
  };

  const getRowBgColor = (status: string) => {
    if (String(status).toUpperCase() === 'DELIVERED') {
      return '#388E3C'; // Solid Green for Delivered
    }
    return '#F57C00'; // Solid Amber/Orange for Not Delivered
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
        <Text style={[styles.headerCell, { flex: 2, textAlign: 'left' }]}>Product & Shop</Text>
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
                  {item.pickupLocation || '—'} ({item.productNetWeight}{item.productMetric})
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
                setActiveFilter('delivered');
                setFilterModalVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={[styles.optionText, activeFilter === 'delivered' && { color: ht.primary }]}>
                Delivered Pickups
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
                Not Delivered Pickups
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
    backgroundColor: '#FAF9F5', // Creamy color matching the screenshot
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
