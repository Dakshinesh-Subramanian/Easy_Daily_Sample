import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useColorScheme } from '../../hooks/useColorScheme';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useStoredAppTheme } from '../HomePage';
import { useAuth } from '../AuthContext';
import { apiService } from '../../services/apiService';

interface SubscriptionHistoryScreenProps { 
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  onBack: () => void;
}

export default function SubscriptionHistoryScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  onBack,
}: SubscriptionHistoryScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dataList, setDataList] = useState<any[]>([]);
  const [billingList, setBillingList] = useState<any[]>([]);
  const [activeSubs, setActiveSubs] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);

  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    setDrawerHeaderTitle('Subscription History');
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
    loadHistory();
  }, []);

  // Helper: build a consistent product key from any item shape
  const getProdKey = (item: any): string => {
    const short = item.milkShortName || item.productName || item.productCode || item.milkType || 'FCM';
    const weight = item.productNetWeight || item.netWeight || '500';
    const metric = item.productMetric || item.metric || 'ml';
    return `${short} ${weight}/${metric}`;
  };

  const loadHistory = async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const [resHistory, resBilling, resSubs] = await Promise.all([
        apiService.getSubscriptionDeliveryHistory(authToken),
        apiService.getSubscriptionBillingMonthList(authToken).catch(() => null),
        apiService.getSubscriptionListEdit(authToken).catch(() => null),
      ]);
      console.log('--- SUBSCRIPTION HISTORY API RESPONSE ---');
      console.log(JSON.stringify(resHistory, null, 2));

      // Robustly extract list from multiple possible response structures
      const extractList = (res: any): any[] => {
        if (!res || !res.success) return [];
        const d = res.data;
        if (!d) return [];
        // Try all known shapes
        const candidates = [
          d?.response,
          d?.data?.response,
          d?.deliveryHistoryList,
          d?.data?.deliveryHistoryList,
          d?.subscriptionDeliveryHistoryList,
          d?.data?.subscriptionDeliveryHistoryList,
          d?.list,
          d?.data?.list,
          d,  // sometimes data itself is the array
        ];
        for (const c of candidates) {
          if (Array.isArray(c) && c.length > 0) return c;
        }
        return [];
      };

      let list = extractList(resHistory);
      setDataList(list);

      let bList: any[] = [];
      if (resBilling && resBilling.success) {
        bList = extractList(resBilling);
        // Also try direct array at data level for billing
        if (bList.length === 0 && Array.isArray(resBilling.data)) {
          bList = resBilling.data;
        }
      }
      setBillingList(bList);

      if (resSubs && resSubs.success) {
        const subs = resSubs.data?.response?.activeSubscriptions || [];
        setActiveSubs(subs);
      }

      // Pre-select product from merged list
      const mergedProducts = Array.from(
        new Set([
          ...list.map(getProdKey),
          ...bList.map(getProdKey),
        ])
      );
      if (mergedProducts.length > 0) {
        setSelectedProduct(mergedProducts[0]);
      }
    } catch (e) {
      console.error('Error loading subscription delivery history:', e);
    } finally {
      setLoading(false);
    }
  };

  // Dynamically build the product mappings from both fetched lists
  const uniqueLegends = useMemo(() => {
    const map = new Map<string, string>();
    const merged = [...dataList, ...billingList];
    merged.forEach((item) => {
      const shortName = String(item.milkShortName || item.productName || item.productCode || '').trim();
      const fullName = String(item.milkType || item.productName || item.milkShortName || '').trim();
      if (shortName && fullName && !map.has(shortName)) {
        map.set(shortName, fullName);
      }
    });
    return Array.from(map.entries());
  }, [dataList, billingList]);

  // Get unique products combined
  const products = useMemo(() => {
    return Array.from(
      new Set([
        ...dataList.map(getProdKey),
        ...billingList.map(getProdKey),
      ])
    );
  }, [dataList, billingList]);

  // Filter list by selected product
  const filteredList = useMemo(() => {
    if (!selectedProduct || dataList.length === 0) return [];
    return dataList.filter((item) => getProdKey(item) === selectedProduct);
  }, [dataList, selectedProduct]);

  // Helper to resolve the baseline/subscribed parent quantity for a history item
  const getParentQty = (item: any): number => {
    const subId = item.subscriptionsID || item.subscriptionsId || item.subscriptionId;
    const foundSub = activeSubs.find((s) => s.id === subId);
    return foundSub
      ? (parseInt(foundSub.quantity, 10) || 1)
      : (parseInt(item.actualDeliveryQuantity, 10) || 1);
  };

  // Calculate totals
  const totalSubscribed = filteredList.reduce((acc, item) => acc + (parseInt(item.quantity, 10) || 0), 0);
  const totalChanged = filteredList.reduce((acc, item) => {
    const itemQty = parseInt(item.quantity, 10) || 0;
    const parentQty = getParentQty(item);
    return acc + (itemQty - parentQty);
  }, 0);
  const totalDelivered = filteredList.reduce((acc, item) => {
    if (item.status === 'DELIVERED') {
      return acc + (parseInt(item.actualDeliveryQuantity, 10) || 0);
    }
    return acc;
  }, 0);

  // Read price
  const sampleItem = filteredList[0] || billingList.find((item) => {
    const prodKey = `${item.milkShortName || 'FCM'} ${item.productNetWeight || '500'}/${item.productMetric || 'ml'}`;
    return prodKey === selectedProduct;
  });
  const unitPrice = sampleItem ? parseFloat(sampleItem.milkPrice || '33.33') : 33.33;
  const totalPrice = totalSubscribed * unitPrice;

  return (
    <View style={[styles.container, { backgroundColor: ht.pageBg }]}>
      {/* Legends */}
      <View style={styles.legendContainer}>
        <View style={styles.leftLegend}>
          {uniqueLegends.map(([shortName, fullName]) => (
            <Text key={shortName} style={styles.legendText}>
              {shortName} = {fullName}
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
          {products.map((prod) => {
            const isSelected = selectedProduct === prod;
            return (
              <TouchableOpacity
                key={prod}
                onPress={() => setSelectedProduct(prod)}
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
          {totalSubscribed}S{totalChanged >= 0 ? '+' : ''}{totalChanged}C={totalDelivered}D
        </Text>
        <Text style={styles.summaryText}>
          {totalSubscribed}* ₹{unitPrice.toFixed(2)}={unitPrice * totalSubscribed === 0 ? '-' : `₹${totalPrice.toFixed(2)}`}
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
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={ht.primary} />
        </View>
      ) : filteredList.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No subscription delivery history available</Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => {
            const parentQty = getParentQty(item);
            const itemQty = parseInt(item.quantity, 10) || 0;
            const changeVal = itemQty - parentQty;

            return (
              <View style={styles.tableRow}>
                <View style={[styles.rowCell, { flex: 1.6, alignItems: 'flex-start' }]}>
                  <Text style={styles.rowText}>{item.date || '—'}</Text>
                  <Text style={styles.subRowText}>{item.deliverySlot || '—'}</Text>
                </View>
                <Text style={[styles.rowCell, { flex: 1.8 }]}>{parentQty}</Text>
                <Text style={[styles.rowCell, { flex: 1.3 }]}>
                  {changeVal > 0 ? `+${changeVal}` : changeVal < 0 ? `${changeVal}` : '-'}
                </Text>
                <Text style={[styles.rowCell, { flex: 1.4 }]}>
                  {item.status === 'DELIVERED' ? item.actualDeliveryQuantity : '-'}
                </Text>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  leftLegend: {
    flex: 1.4,
  },
  rightLegend: {
    flex: 1,
    alignItems: 'flex-end',
  },
  legendText: {
    fontSize: 12,
    color: '#424242',
    lineHeight: 16,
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
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  pillText: {
    fontSize: 14,
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#424242',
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
  tableRow: {
    flexDirection: 'row',
    backgroundColor: '#D32F2F', // Red rows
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
    color: '#FFCDD2',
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
  },
});
