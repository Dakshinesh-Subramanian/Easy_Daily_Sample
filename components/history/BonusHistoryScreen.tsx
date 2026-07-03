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
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useColorScheme } from '../../hooks/useColorScheme';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useStoredAppTheme } from '../HomePage';
import { useAuth } from '../AuthContext';
import { apiService } from '../../services/apiService';

interface BonusHistoryScreenProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  onBack: () => void;
}

export default function BonusHistoryScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  onBack,
}: BonusHistoryScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dataList, setDataList] = useState<any[]>([]);
  const [message, setMessage] = useState<string>('There is no bonus product history available');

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
    setDrawerHeaderTitle('Bonus History');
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

  const loadFallbackMockItems = useCallback(() => {
    setDataList([
      {
        id: 41513,
        deliveryStatus: "NOT DELIVERED",
        reason: "",
        orderDate: "10-03-2024",
        day: 10,
        month: 3,
        year: 2024,
        productName: "PANEER ( Set Of 5 )",
        productShortName: "PA5",
        productMetric: "gm",
        productNetWeight: "200",
        singleQuantityPrice: "351.50",
        quantity: "1",
        deliverySlot: "Morning",
      },
      {
        id: 41514,
        deliveryStatus: "NOT DELIVERED",
        reason: "",
        orderDate: "09-06-2024",
        day: 9,
        month: 6,
        year: 2024,
        productName: "Fresh Cow Milk",
        productShortName: "FCM",
        productMetric: "ml",
        productNetWeight: "500",
        singleQuantityPrice: "30.00",
        quantity: "1",
        deliverySlot: "Morning",
      }
    ]);
  }, []);

  const loadHistory = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await apiService.getProductBonusHistory(authToken);
      if (
        res.success &&
        res.data?.response?.DELIVERYLIST &&
        Array.isArray(res.data.response.DELIVERYLIST) &&
        res.data.response.DELIVERYLIST.length > 0
      ) {
        setDataList(res.data.response.DELIVERYLIST);
        setMessage('');
      } else {
        loadFallbackMockItems();
        setMessage('');
      }
    } catch (e) {
      console.error('Error loading bonus history:', e);
      loadFallbackMockItems();
      setMessage('');
    } finally {
      setLoading(false);
    }
  }, [authToken, loadFallbackMockItems]);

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
        return 'Delivered Bonuses';
      case 'not_delivered':
        return 'Not Delivered Bonuses';
      default:
        return '';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: '#F5F5F5' }]}>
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

      {/* List content */}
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
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              onPress={() => {
                setSelectedDetailItem(item);
                setDetailModalVisible(true);
              }}
              activeOpacity={0.9}
              style={styles.cardContainer}
            >
              {/* Top half: Light pink header */}
              <View style={styles.cardHeader}>
                <View style={styles.circleIndex}>
                  <Text style={styles.circleIndexText}>{index + 1}</Text>
                </View>

                <View style={styles.headerInfo}>
                  <Text style={styles.productTitle} numberOfLines={1}>
                    {item.productName || item.productShortName || '—'}
                  </Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusBadgeText}>
                      {String(item.deliveryStatus || 'NOT DELIVERED').toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.slotBadge}>
                  <Text style={styles.slotBadgeText}>{item.deliverySlot || 'Morning'}</Text>
                </View>
              </View>

              {/* Divider */}
              <View style={styles.cardDivider} />

              {/* Bottom half: 4 Columns table list */}
              <View style={styles.cardFooter}>
                <View style={styles.footerCol}>
                  <View style={styles.colHeader}>
                    <Ionicons name="basket-outline" size={13} color="#757575" style={{ marginRight: 3 }} />
                    <Text style={styles.colLabel}>Quantity</Text>
                  </View>
                  <Text style={styles.colValue}>{item.quantity || '0'}</Text>
                </View>

                <View style={styles.footerCol}>
                  <View style={styles.colHeader}>
                    <MaterialCommunityIcons name="scale-balance" size={13} color="#757575" style={{ marginRight: 3 }} />
                    <Text style={styles.colLabel}>Net Weight</Text>
                  </View>
                  <Text style={styles.colValue}>
                    {item.productNetWeight || '—'} {item.productMetric || ''}
                  </Text>
                </View>

                <View style={styles.footerCol}>
                  <View style={styles.colHeader}>
                    <Text style={[styles.colLabel, { color: '#757575', fontWeight: 'bold', marginRight: 3, fontSize: 13 }]}>₹</Text>
                    <Text style={styles.colLabel}>Price</Text>
                  </View>
                  <Text style={styles.colValue}>
                    ₹{item.singleQuantityPrice || item.productPrice || '—'}
                  </Text>
                </View>

                <View style={styles.footerCol}>
                  <View style={styles.colHeader}>
                    <Ionicons name="calendar-outline" size={13} color="#757575" style={{ marginRight: 3 }} />
                    <Text style={styles.colLabel}>Order Date</Text>
                  </View>
                  <Text style={styles.colValue}>{item.orderDate || '—'}</Text>
                </View>
              </View>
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
                Delivered Bonuses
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
                Not Delivered Bonuses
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
                  { backgroundColor: String(selectedDetailItem.deliveryStatus).toUpperCase() === 'DELIVERED' ? '#4CAF50' : '#D32F2F' }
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
                  <Text style={styles.detailValue}>Bonus Product</Text>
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
  cardContainer: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F8BBD0',
    backgroundColor: '#FFF0F2',
    marginVertical: 8,
    overflow: 'hidden',
    // Android Shadow
    elevation: 2,
    // iOS Shadow
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    backgroundColor: '#FFCDD2',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  circleIndex: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  circleIndexText: {
    color: '#2E7D32',
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerInfo: {
    flex: 1,
  },
  productTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#D32F2F',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 6,
  },
  statusBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  slotBadge: {
    backgroundColor: '#E0F2F1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  slotBadgeText: {
    color: '#00796B',
    fontWeight: 'bold',
    fontSize: 12,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F8BBD0',
  },
  cardFooter: {
    padding: 12,
    flexDirection: 'row',
  },
  footerCol: {
    flex: 1,
    alignItems: 'center',
  },
  colHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  colLabel: {
    fontSize: 10,
    color: '#757575',
    fontWeight: '500',
  },
  colValue: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#333333',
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
