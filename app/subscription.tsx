import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../components/AuthContext';
import PaymentGatewayModal from '../components/PaymentGatewayModal';
import PaymentStatusModal from '../components/PaymentStatusModal';
import apiService from '../services/apiService';
import appConfigService from '../services/appConfigService';
import { launchRazorpay } from '../services/paymentGatewayService';
import { subscriptionApi } from '../services/subscriptionApi';
import { logger } from '../src/services/logger';
import { resolveHomeTheme } from '../utils/homeTheme';
import { getSelectedAddress, setSelectedAddress } from '../utils/sessionStorage';

type PickerType = 'start' | 'end';

type ActiveCoupon = {
  couponsId: number;
  couponsName: string;
  couponsDescription?: string;
  couponsCode: string;
  couponsAmount?: string;
  couponMinAmt?: string;
  couponMaxAmt?: string;
  couponOfferPercentage?: string;
  couponsPercentageEnabled?: boolean;
  couponsSubscriptionEnabled?: boolean;
  couponsDeliverySlotId?: number;
  couponsValidEnd?: string; // DD-MM-YYYY
};

export default function SubscriptionPage() {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() ?? 'light';
  const { authToken } = useAuth();
  const params = useLocalSearchParams<{ product: string }>();

  const [ht, setHt] = useState(resolveHomeTheme(null, scheme));

  const productRaw = useMemo(() => {
    try {
      const p = JSON.parse(params.product || '{}');
      return p;
    } catch (e) {
      return {};
    }
  }, [params.product]);

  // -- States --
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [initialData, setInitialData] = useState<any>(null);
  const [address, setAddress] = useState<any>(null);

  // Core states required by guidelines
  const [subscriptionType, setSubscriptionType] = useState<'prepaid' | 'postpaid' | 'wallet-prepaid'>('prepaid');
  const [deliveryMode, setDeliveryMode] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string>(''); // YYYY-MM-DD
  const [endDate, setEndDate] = useState<string>(''); // YYYY-MM-DD
  const [totalDays, setTotalDays] = useState<number>(1);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [maxDays, setMaxDays] = useState<number>(30);
  const [deliverySlotList, setDeliverySlotList] = useState<any[]>([]);

  // Other necessary helper states
  const [quantity, setQuantity] = useState(1);
  const [initialAllowedDate, setInitialAllowedDate] = useState<string>(''); // YYYY-MM-DD
  const [selectedDates, setSelectedDates] = useState<string[]>([]); // YYYY-MM-DD[]
  const [couponCode, setCouponCode] = useState('');
  const [previewData, setPreviewData] = useState<any>(null);
  const [showCoupons, setShowCoupons] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);

  // --- Payment Details Modal state ---
  const [paymentDetailsVisible, setPaymentDetailsVisible] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState<any>(null);
  const [useWalletBalance, setUseWalletBalance] = useState(true);
  const [useMyCash, setUseMyCash] = useState(true);
  const [pendingSubscriptionId, setPendingSubscriptionId] = useState<string>('');

  // --- Gateway selection modal ---
  const [gatewayModalVisible, setGatewayModalVisible] = useState(false);
  const [gatewayOptions, setGatewayOptions] = useState<{ id: string; label: string; description?: string }[]>([]);
  const [selectedGatewayId, setSelectedGatewayId] = useState('');
  const [pendingWalletFlag, setPendingWalletFlag] = useState(false);
  const [pendingCashFlag, setPendingCashFlag] = useState(false);

  // --- Wallet success / payment status modal ---
  const [walletSuccessVisible, setWalletSuccessVisible] = useState(false);
  const [paymentStatusVisible, setPaymentStatusVisible] = useState(false);
  const [paymentStatusSuccess, setPaymentStatusSuccess] = useState(false);

  const [activeCoupons, setActiveCoupons] = useState<ActiveCoupon[]>([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState<ActiveCoupon | null>(null);
  const [couponDiscount, setCouponDiscount] = useState<number>(0);
  const [expandedCouponId, setExpandedCouponId] = useState<number | null>(null);

  const [minLimit, setMinLimit] = useState(1);
  const [slotQtyById, setSlotQtyById] = useState<Record<string, number>>({});
  const couponRemovalGuardRef = useRef<string>('');
  const slotPreviewGuardRef = useRef<string>('');
  const selectedSlotsKey = useMemo(() => (selectedSlots || []).slice().sort().join('|'), [selectedSlots]);

  const formatForUI = (dStr: string) => {
    if (!dStr) return '';
    const parts = dStr.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dStr;
  };
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [pickerType, setPickerType] = useState<PickerType>('start');
  const [viewMonth, setViewMonth] = useState(new Date());

  const [tempCalendarDate, setTempCalendarDate] = useState<string>(''); // YYYY-MM-DD
  const [tempSelectedDates, setTempSelectedDates] = useState<string[]>([]); // YYYY-MM-DD[]

  const productId = String(productRaw.productId || productRaw.id || '');
  const pName = productRaw.name || productRaw.productName || 'Product';
  const pImg = productRaw.imageURL || productRaw.imageUrl || productRaw.productImage || 'https://via.placeholder.com/120';
  const pUnit = [productRaw.netWeight || productRaw.productNetWeight, productRaw.metric || productRaw.productMetric].filter(Boolean).join(' ');

  const pPrepaid = initialData?.response?.prepaidPrice || productRaw.prepaidPrice || '0.00';
  const pPostpaid = initialData?.response?.postpaidPrice || productRaw.postpaidPrice || '0.00';

  const useSlotBasedQuantity = useMemo(() => {
    const raw = (initialData as any)?.response?.useSlotBasedQuantity;
    if (raw === true || raw === 'true' || raw === 1 || raw === '1') return true;
    return false;
  }, [initialData]);

  // const useSlotBasedQuantity = true
  const availableCoupons = useMemo(() => activeCoupons, [activeCoupons]);

  // Date format converters (Backend expects DD-MM-YYYY, React Native Calendar uses YYYY-MM-DD)
  const toBackendDate = (dateStr: string) => {
    if (!dateStr) return '';
    if (dateStr.includes('-') && dateStr.split('-')[0].length === 4) {
      const [y, m, d] = dateStr.split('-');
      return `${d}-${m}-${y}`;
    }
    return dateStr;
  };

  const toStateDate = (dateStr: string) => {
    if (!dateStr) return '';
    if (dateStr.includes('-') && dateStr.split('-')[0].length === 2) {
      const [d, m, y] = dateStr.split('-');
      return `${y}-${m}-${d}`;
    }
    return dateStr;
  };

  const mapModeToBackend = (mode: string) => {
    switch (mode) {
      case 'daily': return 'Daily';
      case 'alternative_days': return 'Alternative Days';
      case 'every_3_days': return 'Every 3 Days';
      case 'weekdays': return 'Weekdays';
      case 'weekend': return 'Weekend';
      case 'custom': return 'Custom';
      default: return mode;
    }
  };

  const mapModeToState = (modeName: string) => {
    switch (modeName) {
      case 'Daily': return 'daily';
      case 'Alternative Days': return 'alternative_days';
      case 'Every 3 Days': return 'every_3_days';
      case 'Weekdays': return 'weekdays';
      case 'Weekend': return 'weekend';
      case 'Custom': return 'custom';
      default: return modeName.toLowerCase();
    }
  };

  const mapTypeToBackend = (type: 'prepaid' | 'postpaid' | 'wallet-prepaid') => {
    if (type === 'postpaid') return 'Postpaid';
    return 'Prepaid';
  };

  const resolveDeliverySlotsPayload = (slotValues: string | string[]) => {
    const ids = Array.isArray(slotValues) ? slotValues : (slotValues ? [slotValues] : []);
    const names = ids.map(id => {
      const s = deliverySlotList.find((x: any) => String(x.deliverySlotId) === String(id));
      return String(s?.deliverySlotName ?? s?.deliverySlotDeliveryName ?? id);
    }).filter(Boolean);
    return {
      deliverySlots: names,
      deliverySlotQuantities: useSlotBasedQuantity
        ? ids.map((id) => String(Math.max(0, Math.floor(slotQtyById[String(id)] ?? 0))))
        : names.map(() => String(quantity)),
    };
  };

  const normalizeSlotAllocations = useCallback((
    ids: string[],
    total: number,
    prev: Record<string, number>,
    preferId?: string
  ) => {
    const safeTotal = Math.max(0, Math.floor(total));
    const next: Record<string, number> = {};
    ids.forEach((id) => { next[id] = Math.max(0, Math.floor(prev[id] ?? 0)); });
    if (ids.length === 0) return next;

    let sum = ids.reduce((acc, id) => acc + (next[id] ?? 0), 0);
    const primary = preferId && ids.includes(preferId) ? preferId : ids[0];
    if (sum === 0) {
      next[primary] = safeTotal;
      sum = safeTotal;
    }

    if (sum > safeTotal) {
      let over = sum - safeTotal;
      for (let i = ids.length - 1; i >= 0 && over > 0; i--) {
        const id = ids[i];
        const take = Math.min(over, next[id]);
        next[id] -= take;
        over -= take;
      }
    } else if (sum < safeTotal) {
      next[primary] += (safeTotal - sum);
    }
    return next;
  }, []);

  const resolveDeliverySlotsPayloadForIds = useCallback((slotIds: string[], totalQty: number) => {
    const ids = (Array.isArray(slotIds) ? slotIds : []).map(String).filter(Boolean);
    const names = ids.map((id) => {
      const s = deliverySlotList.find((x: any) => String(x.deliverySlotId) === String(id));
      return String(s?.deliverySlotName ?? s?.deliverySlotDeliveryName ?? id);
    });

    if (!useSlotBasedQuantity) {
      return {
        deliverySlots: names,
        deliverySlotQuantities: names.map(() => String(totalQty)),
      };
    }

    const normalized = normalizeSlotAllocations(ids, totalQty, slotQtyById, ids[0]);
    return {
      deliverySlots: names,
      deliverySlotQuantities: ids.map((id) => String(Math.max(0, Math.floor(normalized[id] ?? 0)))),
    };
  }, [deliverySlotList, useSlotBasedQuantity, normalizeSlotAllocations, slotQtyById]);

  const normalizeSlots = (rawSlots: any[]): any[] => {
    return (Array.isArray(rawSlots) ? rawSlots : [])
      .filter((s: any) => {
        const activeRaw = s?.isActive ?? s?.deliverySlotActiveStatus ?? s?.deliverySlotEnabled ?? true;
        return String(activeRaw).toLowerCase() === '1' || String(activeRaw).toLowerCase() === 'true';
      })
      .map((s: any, idx: number) => ({
        ...s,
        deliverySlotId: String(s?.deliverySlotId ?? s?.id ?? ''),
        deliverySlotName: String(s?.deliverySlotName ?? s?.deliverySlotDeliveryName ?? s?.slotName ?? ''),
        // Auto-check the first slot
        isChecked: idx === 0,
      }))
      .filter((s: any) => s.deliverySlotId && s.deliverySlotName);
  };

  const getMinQtyForType = (type: 'prepaid' | 'postpaid' | 'wallet-prepaid') => {
    return Number(type === 'postpaid' ? productRaw.postpaidMinQuantity : productRaw.prepaidMinQuantity) || 1;
  };

  const getMinQty = useCallback(() => {
    return getMinQtyForType(subscriptionType);
  }, [subscriptionType, productRaw]);

  const getMaxQty = useCallback(() => {
    return Number(subscriptionType === 'postpaid' ? productRaw.postpaidMaxQuantity : productRaw.prepaidMaxQuantity) || 99;
  }, [subscriptionType, productRaw]);

  useEffect(() => {
    const loadTheme = async () => {
      const fallback = await appConfigService.getSelectedTheme();
      setHt(resolveHomeTheme(null, scheme, fallback));
    };
    loadTheme();
  }, [scheme]);

  const parseDdMmYyyy = (d: string | undefined | null) => {
    if (!d) return null;
    const parts = String(d).split('-');
    if (parts.length !== 3) return null;
    const [dd, mm, yyyy] = parts.map((x) => Number(x));
    if (!dd || !mm || !yyyy) return null;
    const dt = new Date(yyyy, mm - 1, dd);
    if (Number.isNaN(dt.getTime())) return null;
    return dt;
  };

  const isCouponExpired = (c: ActiveCoupon) => {
    const end = parseDdMmYyyy(c.couponsValidEnd);
    if (!end) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    return end.getTime() < today.getTime();
  };

  const computeCouponDiscount = useCallback((totalAmount: number, c: ActiveCoupon | null) => {
    if (!c || totalAmount <= 0) return 0;
    const minAmt = Number(c.couponMinAmt ?? 0) || 0;
    if (minAmt > 0 && totalAmount < minAmt) return 0;
    if (isCouponExpired(c)) return 0;
    if (c.couponsSubscriptionEnabled === false) return 0;

    const maxAmt = Number(c.couponMaxAmt ?? 0) || 0;
    const percentEnabled = Boolean(c.couponsPercentageEnabled);
    let discount = 0;
    if (percentEnabled) {
      const pct = Number(c.couponOfferPercentage ?? 0) || 0;
      discount = (totalAmount * pct) / 100;
      if (maxAmt > 0) discount = Math.min(discount, maxAmt);
    } else {
      discount = Number(c.couponsAmount ?? 0) || 0;
      if (maxAmt > 0) discount = Math.min(discount, maxAmt);
    }
    discount = Math.max(0, Math.min(totalAmount, discount));
    return Math.floor(discount * 100) / 100;
  }, []);

  const getCouponInvalidReason = useCallback((totalAmount: number, c: ActiveCoupon) => {
    if (c.couponsSubscriptionEnabled === false) return 'This coupon is not applicable for subscriptions.';
    if (isCouponExpired(c)) return 'This coupon has expired.';
    const minAmt = Number(c.couponMinAmt ?? 0) || 0;
    if (minAmt > 0 && totalAmount < minAmt) return `Minimum order amount is ₹${minAmt}.`;
    const restrictedSlotId = Number(c.couponsDeliverySlotId ?? 0) || 0;
    if (restrictedSlotId > 0) {
      const selected = (selectedSlots || []).some((id) => String(id) === String(restrictedSlotId));
      if (!selected) return 'This coupon is applicable only for a specific delivery slot.';
    }
    return null;
  }, [selectedSlotsKey]);

  const fetchActiveCoupons = useCallback(async () => {
    if (!authToken) return;
    setCouponsLoading(true);
    const res = await subscriptionApi.getActiveCoupons({ authToken });
    setCouponsLoading(false);
    if (res.success) {
      const list: ActiveCoupon[] = Array.isArray(res.data?.response) ? res.data.response : [];
      const filtered = list.filter((c) => c?.couponsSubscriptionEnabled === true);
      setActiveCoupons(filtered);
    } else {
      setActiveCoupons([]);
    }
  }, [authToken]);

  useEffect(() => {
    if (showCoupons) void fetchActiveCoupons();
  }, [showCoupons, fetchActiveCoupons]);

  const slotAllocationSum = useMemo(() => {
    if (!useSlotBasedQuantity) return quantity;
    return (selectedSlots || []).reduce((acc, id) => acc + (slotQtyById[String(id)] ?? 0), 0);
  }, [useSlotBasedQuantity, selectedSlotsKey, slotQtyById, quantity]);

  const adjustSlotQuantity = useCallback((slotId: string, delta: number) => {
    const ids = (selectedSlots || []).map(String);
    if (!useSlotBasedQuantity || ids.length === 0) return;

    setSlotQtyById((prev) => {
      const total = Math.max(0, Math.floor(quantity));
      if (ids.length === 1) {
        return { [ids[0]]: total };
      }
      const cur = normalizeSlotAllocations(ids, total, prev, slotId);
      const currentValue = cur[slotId] ?? 0;
      const desired = Math.max(0, Math.min(total, currentValue + delta));
      const diff = desired - currentValue;
      if (diff === 0) return cur;
      cur[slotId] = desired;

      if (diff > 0) {
        let remaining = diff;
        for (let i = ids.length - 1; i >= 0 && remaining > 0; i--) {
          const otherId = ids[i];
          if (otherId === slotId) continue;
          const take = Math.min(remaining, cur[otherId] ?? 0);
          cur[otherId] = (cur[otherId] ?? 0) - take;
          remaining -= take;
        }
      } else {
        const add = -diff;
        const receiver = ids.find((id) => id !== slotId) ?? slotId;
        cur[receiver] = (cur[receiver] ?? 0) + add;
      }

      return normalizeSlotAllocations(ids, total, cur, slotId);
    });
  }, [useSlotBasedQuantity, selectedSlotsKey, quantity, normalizeSlotAllocations]);

  useEffect(() => {
    if (!useSlotBasedQuantity) return;
    const ids = (selectedSlots || []).map(String);
    setSlotQtyById((prev) => {
      const next = normalizeSlotAllocations(ids, quantity, prev, ids[0]);
      const prevKeys = Object.keys(prev).sort().join('|');
      const nextKeys = Object.keys(next).sort().join('|');
      if (prevKeys !== nextKeys) return next;
      for (const id of ids) {
        if ((prev[id] ?? 0) !== (next[id] ?? 0)) return next;
      }
      return prev;
    });
  }, [useSlotBasedQuantity, selectedSlotsKey, quantity, normalizeSlotAllocations]);

  useEffect(() => {
    if (!selectedCoupon) return;
    const totalAmount = Number(previewData?.response?.amountWithTaxOther ?? previewData?.response?.TOTALAMOUNT ?? previewData?.response?.totalAmount ?? 0);
    const reason = getCouponInvalidReason(totalAmount, selectedCoupon);
    if (reason) {
      setSelectedCoupon(null);
      setCouponDiscount(0);
      setCouponCode('');
      const key = `${selectedCoupon.couponsId}:${reason}`;
      if (couponRemovalGuardRef.current !== key) {
        couponRemovalGuardRef.current = key;
        Alert.alert('Coupon Removed', reason);
      }
      return;
    }
    setCouponDiscount(computeCouponDiscount(totalAmount, selectedCoupon));
  }, [selectedCoupon, previewData, computeCouponDiscount, getCouponInvalidReason, selectedSlotsKey, slotQtyById, quantity, totalDays, startDate, endDate]);

  useEffect(() => {
    if (!useSlotBasedQuantity) return;
    if (!deliveryMode) return;
    const slotIds = selectedSlots || [];
    if (!slotIds.length) return;
    const hasStart = deliveryMode === 'custom' ? (selectedDates || []).length > 0 : !!startDate;
    if (!hasStart) return;
    if (slotAllocationSum !== quantity) return;

    const allocKey = slotIds
      .map((id) => `${id}:${slotQtyById[String(id)] ?? 0}`)
      .join(',');
    const key = [
      deliveryMode,
      startDate,
      endDate,
      String(totalDays),
      String(quantity),
      couponCode,
      selectedSlotsKey,
      allocKey,
      deliveryMode === 'custom' ? (selectedDates || []).join(',') : '',
    ].join('|');

    if (slotPreviewGuardRef.current === key) return;
    slotPreviewGuardRef.current = key;
    void triggerPreview(startDate, endDate, slotIds, totalDays, quantity, couponCode, false, deliveryMode === 'custom' ? selectedDates : undefined);
  }, [useSlotBasedQuantity, deliveryMode, selectedSlotsKey, slotQtyById, quantity, slotAllocationSum, startDate, endDate, totalDays, couponCode, selectedDates]);

  const loadAddress = useCallback(async () => {
    if (!authToken) return;
    try {
      const sessionAddr = await getSelectedAddress();
      if (sessionAddr) {
        setAddress(sessionAddr);
        logger.debug('SubscriptionPage', 'Loaded address from session storage', sessionAddr);
        return;
      }
      const res = await apiService.getDeliveryAddressList(authToken);
      if (res.success) {
        const list = res.data?.response?.userLocationList || [];
        const def = list.find((a: any) => a.is_default === '1') || list[0];
        if (def) {
          setAddress(def);
          await setSelectedAddress(def);
          logger.debug('SubscriptionPage', 'Loaded address from API', def);
        }
      }
    } catch (e) {
      logger.error('SubscriptionPage', 'Error loading address', e);
    }
  }, [authToken]);

  const init = useCallback(async () => {
    if (!authToken || !productId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      logger.debug('SubscriptionPage', 'Initializing screen', { productId });
      const [initRes] = await Promise.all([
        subscriptionApi.getInitialData({ productId, authToken }),
        loadAddress(),
      ]);
      if (initRes.success) {
        setInitialData(initRes.data);
        logger.debug('SubscriptionPage', 'Loaded initial data', initRes.data);
        const limitVal = Number(initRes.data?.response?.subscriptionMinLimit || 1);
        setMinLimit(limitVal);
        setTotalDays(limitVal);
        const pEnabled = productRaw.prepaidEnabled ?? true;
        const sEnabled = productRaw.postpaidEnabled ?? true;
        let startType: 'prepaid' | 'postpaid' = 'prepaid';
        if (pEnabled) startType = 'prepaid';
        else if (sEnabled) startType = 'postpaid';
        setSubscriptionType(startType);
        setQuantity(getMinQtyForType(startType));
      }
    } catch (e) {
      logger.error('SubscriptionPage', 'Error initializing screen', e);
    } finally {
      setLoading(false);
    }
  }, [authToken, productId, productRaw, loadAddress]);

  useFocusEffect(useCallback(() => { void loadAddress(); }, [loadAddress]));
  useEffect(() => { void init(); }, [init]);

  const refreshSubscriptionType = (type: 'Prepaid' | 'Postpaid') => {
    const nextType = type === 'Postpaid' ? 'postpaid' : 'prepaid';
    logger.debug('SubscriptionPage', 'Subscription type selected', { subscriptionType: nextType });
    setSubscriptionType(nextType);
    setDeliveryMode(null);
    setStartDate('');
    setInitialAllowedDate('');
    setEndDate('');
    setSelectedDates([]);
    setTotalDays(1);
    setDeliverySlotList([]);
    setSelectedSlots([]);
    setSlotQtyById({});
    setPreviewData(null);
    setQuantity(getMinQtyForType(nextType));
    setSelectedCoupon(null);
    setCouponDiscount(0);
    setExpandedCouponId(null);
    setCouponCode('');
  };

  const onModeClick = async (modeName: string) => {
    const stateMode = mapModeToState(modeName);
    logger.debug('SubscriptionPage', 'Mode selected', { modeName, stateMode });
    if (deliveryMode === stateMode) {
      logger.debug('SubscriptionPage', 'Mode unchanged; ignoring', { stateMode });
      return;
    }

    // 1. Mode Change Rule: Clear previously selected dates, totalDays, and reset slot selection before calling API 1
    logger.debug('SubscriptionPage', 'Clearing selection due to mode change', { stateMode });
    setDeliveryMode(stateMode);
    setStartDate('');
    setInitialAllowedDate('');
    setEndDate('');
    setSelectedDates([]);
    setTempSelectedDates([]);
    setDeliverySlotList([]);
    setSelectedSlots([]);
    setSlotQtyById({});
    setPreviewData(null);
    setTotalDays(1); // Set to default 1 or minLimit before API load
    setSelectedCoupon(null);
    setCouponDiscount(0);
    setExpandedCouponId(null);
    setCouponCode('');

    logger.debug('SubscriptionPage', 'Fetching slot and max days (API 1)', { modeName, subscriptionType });
    setBusy(true);
    const res = await subscriptionApi.getSlotAndMaxDays({
      productId,
      mode: modeName,
      type: mapTypeToBackend(subscriptionType),
      authToken: authToken!
    });
    setBusy(false);

    if (res.success) {
      const rd = res.data?.response;
      logger.debug('SubscriptionPage', 'API 1 success', rd);
      if (rd?.maxDays) {
        setMaxDays(Number(rd.maxDays));
      }
      let finalMinLimit = minLimit;
      if (rd?.subscriptionMinLimit !== undefined && rd?.subscriptionMinLimit !== null) {
        const limitVal = Number(rd.subscriptionMinLimit);
        setMinLimit(limitVal);
        finalMinLimit = limitVal;
        setTotalDays(limitVal);
      } else {
        setTotalDays(minLimit || 1);
      }
      if (rd?.startDate && rd.startDate !== '00-00-0000') {
        const sDateState = toStateDate(rd.startDate);
        setStartDate(sDateState);
        setInitialAllowedDate(sDateState);
        const [y, m, d] = sDateState.split('-').map(Number);
        setViewMonth(new Date(y, m - 1, 1));
        setTempCalendarDate(sDateState);
        logger.debug('SubscriptionPage', 'Start date pre-filled', { startDate: sDateState });
      } else {
        setTempCalendarDate('');
      }

      // Auto-open calendar picker immediately for start date
      setPickerType('start');
      setCalendarVisible(true);
      logger.debug('SubscriptionPage', 'Auto-opening calendar');
    } else {
      logger.error('SubscriptionPage', 'API 1 failed', { error: res.error });
      Alert.alert('Error', res.error || 'Failed to fetch subscription mode limits');
    }
  };

  const countDays = (sStr: string, eStr: string, mode: string) => {
    // Dates are YYYY-MM-DD
    const s = new Date(sStr);
    const e = new Date(eStr);
    if (s.getTime() > e.getTime()) return 1;

    let total = 0;
    const cur = new Date(s);
    while (cur <= e) {
      const diff = Math.round((cur.getTime() - s.getTime()) / (1000 * 3600 * 24));
      if (mode === 'weekdays') {
        if (cur.getDay() !== 0 && cur.getDay() !== 6) total++;
      } else if (mode === 'weekend') {
        if (cur.getDay() === 0 || cur.getDay() === 6) total++;
      } else if (mode === 'alternative_days') {
        if (diff % 2 === 0) total++;
      } else if (mode === 'every_3_days') {
        if (diff % 3 === 0) total++;
      } else {
        total++;
      }
      cur.setDate(cur.getDate() + 1);
    }
    return total;
  };

  const getMinEndDate = (startDateStr: string, mode: string, limit: number) => {
    // startDateStr is YYYY-MM-DD
    const start = new Date(startDateStr);
    if (limit <= 1) return start;

    const res = new Date(start);
    if (mode === 'daily') {
      res.setDate(res.getDate() + (limit - 1));
    } else if (mode === 'alternative_days') {
      res.setDate(res.getDate() + (limit - 1) * 2);
    } else if (mode === 'every_3_days') {
      res.setDate(res.getDate() + (limit - 1) * 3);
    } else if (mode === 'weekdays') {
      let count = 0;
      const cur = new Date(start);
      while (count < limit) {
        if (cur.getDay() !== 0 && cur.getDay() !== 6) {
          count++;
          if (count === limit) break;
        }
        cur.setDate(cur.getDate() + 1);
      }
      return cur;
    } else if (mode === 'weekend') {
      let count = 0;
      const cur = new Date(start);
      while (count < limit) {
        if (cur.getDay() === 0 || cur.getDay() === 6) {
          count++;
          if (count === limit) break;
        }
        cur.setDate(cur.getDate() + 1);
      }
      return cur;
    }
    return res;
  };

  const toStateDashedDate = (date: Date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const getEndDateByDeliveries = (startDateStr: string, mode: string, deliveries: number) => {
    const safeDeliveries = Math.max(1, deliveries);
    const end = getMinEndDate(startDateStr, mode, safeDeliveries);
    return toStateDashedDate(end);
  };

  const onDateClickInCalendar = async (date: string) => {
    // date is YYYY-MM-DD
    logger.debug('SubscriptionPage', 'Calendar date tapped', { date, pickerType, deliveryMode });
    const targetDate = new Date(date);
    const serverStart = initialAllowedDate ? new Date(initialAllowedDate) : new Date();
    serverStart.setHours(0, 0, 0, 0);
    const limitDays = maxDays || minLimit || 30;

    let serverEnd = new Date(serverStart);
    if (pickerType === 'end' && startDate && deliveryMode) {
      serverEnd = getMinEndDate(startDate, deliveryMode, limitDays);
    } else {
      serverEnd.setDate(serverEnd.getDate() + limitDays);
    }
    serverEnd.setHours(23, 59, 59, 999);

    if (targetDate.getTime() < serverStart.getTime() || targetDate.getTime() > serverEnd.getTime()) {
      logger.debug('SubscriptionPage', 'Calendar date outside allowed window', { date });
      return;
    }

    if (pickerType === 'end' && startDate && deliveryMode) {
      const minAllowed = getMinEndDate(startDate, deliveryMode, minLimit);
      if (targetDate.getTime() < minAllowed.getTime()) {
        logger.debug('SubscriptionPage', 'Calendar end date below minLimit', { date, minLimit });
        return;
      }
    }

    if (deliveryMode === 'custom') {
      const exists = tempSelectedDates.includes(date);
      let nextDates = exists ? tempSelectedDates.filter(d => d !== date) : [...tempSelectedDates, date];
      if (nextDates.length > maxDays) {
        logger.debug('SubscriptionPage', 'Custom mode maxDays reached', { maxDays });
        return;
      }
      logger.debug('SubscriptionPage', 'Custom mode dates updated', { count: nextDates.length });
      setTempSelectedDates(nextDates);
      return;
    }

    logger.debug('SubscriptionPage', 'Calendar temp date set', { date });
    setTempCalendarDate(date);
  };

  const onCalendarOk = async () => {
    logger.debug('SubscriptionPage', 'Calendar OK confirmed', { tempCalendarDate, pickerType, deliveryMode });
    setCalendarVisible(false);

    if (deliveryMode === 'custom') {
      setSelectedDates(tempSelectedDates);
      setTotalDays(tempSelectedDates.length);
      logger.debug('SubscriptionPage', 'Custom mode dates set', { count: tempSelectedDates.length });

      if (tempSelectedDates.length > 0) {
        logger.debug('SubscriptionPage', 'Custom mode fetching slots for first date', { date: tempSelectedDates[0] });
        setBusy(true);
        const backendDate = toBackendDate(tempSelectedDates[0]);
        const res = await subscriptionApi.getDeliverySlots({ productId, deliveryDate: backendDate, authToken: authToken! });
        setBusy(false);
        if (res.success) {
          const slots = normalizeSlots(res.data?.response?.deliverySlotList ?? []);
          logger.debug('SubscriptionPage', 'Custom mode slots loaded', { count: slots.length });
          setDeliverySlotList(slots);
          if (slots.length > 0) {
            const slotId = slots[0].deliverySlotId;
            setSelectedSlots([slotId]);
            if (useSlotBasedQuantity) {
              setSlotQtyById({ [String(slotId)]: Math.max(0, Math.floor(quantity)) });
            } else {
              setSlotQtyById({});
            }
            // Fire Preview API with selected slots
            await triggerPreview(tempSelectedDates[0], '', [slotId], tempSelectedDates.length, quantity, couponCode, false, tempSelectedDates);
          } else {
            setSelectedSlots([]);
            setSlotQtyById({});
          }
        } else {
          setDeliverySlotList([]);
          setSelectedSlots([]);
          setSlotQtyById({});
          Alert.alert('Error', res.error || 'Failed to fetch delivery slots');
        }
      }
      return;
    }

    if (!tempCalendarDate) {
      logger.debug('SubscriptionPage', 'Calendar OK ignored: no temp date');
      return;
    }

    // 2. Date Picker "OK" Confirmation Rule: actual state updates and API calls execute ONLY when OK is tapped
    if (pickerType === 'start') {
      logger.debug('SubscriptionPage', 'Start date confirmed', { startDate: tempCalendarDate });
      setStartDate(tempCalendarDate);
      const autoDays = Math.max(minLimit, 1);
      const autoEndDate = deliveryMode ? getEndDateByDeliveries(tempCalendarDate, deliveryMode, autoDays) : '';
      setTotalDays(autoDays);
      setEndDate(autoEndDate);
      // Reset slots and slot selection
      setDeliverySlotList([]);
      setSelectedSlots([]);
      setSlotQtyById({});

      // API 2: Fetch slots for date
      await fetchSlots(tempCalendarDate, autoEndDate, autoDays);
    } else {
      logger.debug('SubscriptionPage', 'End date confirmed', { endDate: tempCalendarDate });
      setEndDate(tempCalendarDate);
      const calculatedDays = deliveryMode ? countDays(startDate, tempCalendarDate, deliveryMode) : totalDays;
      setTotalDays(calculatedDays);
      logger.debug('SubscriptionPage', 'Calculated days for end date selection', { totalDays: calculatedDays });

      // Trigger Preview API
      await triggerPreview(startDate, tempCalendarDate, selectedSlots, calculatedDays);
    }
  };

  const fetchSlots = async (date: string, computedEndDate?: string, computedDays?: number) => {
    const backendDate = toBackendDate(date);
    logger.debug('SubscriptionPage', 'Fetching delivery slots (API 2)', { backendDate });
    setBusy(true);
    // API 2 Call
    const res = await subscriptionApi.getDeliverySlots({ productId, deliveryDate: backendDate, authToken: authToken! });
    setBusy(false);
    if (res.success) {
      const slots = normalizeSlots(res.data?.response?.deliverySlotList ?? []);
      logger.debug('SubscriptionPage', 'Delivery slots loaded', { count: slots.length });
      setDeliverySlotList(slots);
      if (slots.length > 0) {
        const slotId = slots[0].deliverySlotId;
        setSelectedSlots([slotId]);
        if (useSlotBasedQuantity) {
          setSlotQtyById({ [String(slotId)]: Math.max(0, Math.floor(quantity)) });
        } else {
          setSlotQtyById({});
        }
        logger.debug('SubscriptionPage', 'Auto-selected first slot', { slotId });
        // Call preview API with selected slot(s)
        await triggerPreview(
          date,
          computedEndDate ?? '',
          [slotId],
          computedDays ?? (deliveryMode === 'custom' ? selectedDates.length : totalDays),
          quantity,
          couponCode,
          false
        );
      } else {
        setSelectedSlots([]);
        setSlotQtyById({});
        logger.debug('SubscriptionPage', 'No active delivery slots found');
      }
    } else {
      logger.error('SubscriptionPage', 'API 2 failed', { error: res.error });
      setDeliverySlotList([]);
      setSelectedSlots([]);
      setSlotQtyById({});
      Alert.alert('Error', res.error || 'Failed to fetch delivery slots');
    }
  };

  const triggerPreview = async (
    sDate: string,
    eDate: string,
    slotId: string | string[] | undefined,
    tDays: number,
    qty: number = quantity,
    cCode: string = couponCode,
    isManualDays: boolean = false,
    customDatesOverride?: string[]
  ) => {
    // 3. Dependency Safeguard: Do not allow trigger unless a slot is explicitly selected
    const slotIds = Array.isArray(slotId) ? slotId : (slotId ? [slotId] : (selectedSlots || []));
    if (!slotIds || slotIds.length === 0) {
      logger.debug('SubscriptionPage', 'Preview aborted: no slot selected');
      return;
    }

    const datesToUse = customDatesOverride !== undefined
      ? customDatesOverride
      : (deliveryMode === 'custom' ? selectedDates : []);

    const effectiveSDate = deliveryMode === 'custom' ? datesToUse[0] : sDate;

    logger.debug('SubscriptionPage', 'Preview request params', { sDate, eDate, slotId, tDays, qty, cCode, isManualDays, effectiveSDate, datesToUseCount: datesToUse.length });

    if (!effectiveSDate) {
      logger.debug('SubscriptionPage', 'Preview aborted: no start date');
      return;
    }
    if (!deliveryMode) {
      logger.debug('SubscriptionPage', 'Preview aborted: no delivery mode');
      return;
    }

    const backendSDate = toBackendDate(effectiveSDate);
    const backendEDate = toBackendDate(eDate);
    const backendDatesToUse = datesToUse.map(toBackendDate);

    // Conditional Payloads:
    // Case A (Total Days entered): Send { subscriptionNumberOfDeliveries: totalDays, scheduleEndDate: "" }
    // Case B (End Date selected): Send { scheduleStartDate, scheduleEndDate }
    const body = {
      productId,
      subscriptionMode: mapModeToBackend(deliveryMode),
      couponCode: cCode,
      scheduleDeliveryDays: backendDatesToUse,
      scheduleDeliveryDates: backendDatesToUse,
      ...resolveDeliverySlotsPayloadForIds(slotIds.map(String), qty),
      subscriptionNumberOfDeliveries: String(tDays),
      scheduleStartDate: backendSDate,
      scheduleEndDate: isManualDays ? '' : backendEDate,
      subscriptionType: mapTypeToBackend(subscriptionType),
      quantity: String(qty),
    };

    logger.debug('SubscriptionPage', 'Invoking preview (API 3)', { subscriptionType, body });
    setBusy(true);
    let res;
    if (subscriptionType === 'postpaid') {
      res = await subscriptionApi.getPostpaidPreview({ body, authToken: authToken! });
    } else if (subscriptionType === 'wallet-prepaid') {
      res = await subscriptionApi.getWalletPreview({ body, authToken: authToken! });
    } else {
      res = await subscriptionApi.getPrepaidPreview({ body, authToken: authToken! });
    }
    setBusy(false);

    if (res.success) {
      logger.debug('SubscriptionPage', 'API 3 success', res.data);
      setPreviewData(res.data);
      const rd = res.data?.response;
      if (rd?.subscriptionNumberOfDeliveries) {
        setTotalDays(Number(rd.subscriptionNumberOfDeliveries));
      }
      if (rd?.scheduleEndDate && rd.scheduleEndDate !== '00-00-0000') {
        setEndDate(toStateDate(rd.scheduleEndDate));
      }
    } else {
      logger.error('SubscriptionPage', 'API 3 failed', { error: res.error });
      Alert.alert('Preview Error', res.error || 'Failed to update subscription preview');
    }
  };

  const applyCoupon = async (code: string) => {
    if (!code) return;
    logger.debug('SubscriptionPage', 'Validating coupon', { code });
    setBusy(true);
    const body = {
      totalAmount: previewData?.response?.TOTALAMOUNT || '0',
      productId,
      ...resolveDeliverySlotsPayloadForIds((selectedSlots || []).map(String), quantity),
      couponCode: code
    };
    const res = await subscriptionApi.validateCoupon({ body, authToken: authToken! });
    setBusy(false);
    if (res.success) {
      logger.debug('SubscriptionPage', 'Coupon valid', { code });
      setCouponCode(code);
      const match = activeCoupons.find((c) => String(c.couponsCode).toUpperCase() === String(code).toUpperCase()) || null;
      if (match) {
        setSelectedCoupon(match);
        setExpandedCouponId(match.couponsId);
        const totalAmount = Number(previewData?.response?.amountWithTaxOther ?? previewData?.response?.TOTALAMOUNT ?? previewData?.response?.totalAmount ?? 0);
        setCouponDiscount(computeCouponDiscount(totalAmount, match));
      }
      await triggerPreview(startDate, endDate, selectedSlots, totalDays, quantity, code);
      Alert.alert('Success', 'Coupon applied successfully');
    } else {
      logger.warning('SubscriptionPage', 'Coupon invalid', { code, error: res.error });
      setCouponCode('');
      setSelectedCoupon(null);
      setCouponDiscount(0);
      Alert.alert('Error', res.error || 'Invalid coupon');
      await triggerPreview(startDate, endDate, selectedSlots, totalDays, quantity, '');
    }
  };

  const removeCoupon = useCallback(async (showMessage: boolean = false) => {
    setSelectedCoupon(null);
    setCouponDiscount(0);
    setExpandedCouponId(null);
    setCouponCode('');
    if (showMessage) {
      Alert.alert('Coupon Removed', 'Coupon has been removed.');
    }
    if ((selectedSlots || []).length > 0 && deliveryMode) {
      await triggerPreview(startDate, endDate, selectedSlots, totalDays, quantity, '');
    }
  }, [selectedSlotsKey, deliveryMode, startDate, endDate, totalDays, quantity, triggerPreview]);

  const applyCouponFromList = useCallback(async (c: ActiveCoupon) => {
    if (!previewData) {
      Alert.alert('Required', 'Please complete subscription selection to see total amount before applying coupon.');
      return;
    }
    const totalAmount = Number(previewData?.response?.amountWithTaxOther ?? previewData?.response?.TOTALAMOUNT ?? previewData?.response?.totalAmount ?? 0);
    const reason = getCouponInvalidReason(totalAmount, c);
    if (reason) {
      Alert.alert('Not Applicable', reason);
      return;
    }
    setSelectedCoupon(c);
    setExpandedCouponId(c.couponsId);
    setCouponCode(c.couponsCode);
    setCouponDiscount(computeCouponDiscount(totalAmount, c));
    if ((selectedSlots || []).length > 0 && deliveryMode) {
      await triggerPreview(startDate, endDate, selectedSlots, totalDays, quantity, c.couponsCode);
    }
  }, [previewData, selectedSlotsKey, deliveryMode, startDate, endDate, totalDays, quantity, computeCouponDiscount, getCouponInvalidReason, triggerPreview]);

  const handleStartSubscriptionClick = async () => {
    logger.debug('SubscriptionPage', 'Starting subscription submission');
    if (deliveryMode === 'custom' && selectedDates.length < minLimit) {
      Alert.alert('Limit Required', `Subscribe to minimum ${minLimit} days`);
      return;
    }
    if (!startDate || (selectedSlots || []).length === 0 || !deliveryMode) {
      logger.warning('SubscriptionPage', 'Missing required submission fields', { startDate: !!startDate, selectedSlotsCount: (selectedSlots || []).length, hasMode: !!deliveryMode });
      Alert.alert('Required', 'Please select a start date and delivery slot.');
      return;
    }

    setBusy(true);
    const body = {
      quantity: String(quantity),
      productId,
      scheduleEndDate: toBackendDate(endDate),
      subscriptionType: mapTypeToBackend(subscriptionType),
      scheduleStartDate: deliveryMode === 'custom' ? toBackendDate(selectedDates[0]) : toBackendDate(startDate),
      subscriptionNumberOfDeliveries: String(totalDays),
      ...resolveDeliverySlotsPayloadForIds((selectedSlots || []).map(String), quantity),
      scheduleDeliveryDays: selectedDates.map(toBackendDate),
      couponCode,
      subscriptionMode: mapModeToBackend(deliveryMode),
    };

    logger.debug('SubscriptionPage', 'Submitting subscription (Step 7a)', body);
    const res = await subscriptionApi.startSubscription({ body, authToken: authToken! });
    setBusy(false);

    if (!res.success) {
      logger.error('SubscriptionPage', 'Subscription submission failed', { error: res.error });
      Alert.alert('Error', res.error || 'Failed to start subscription');
      return;
    }

    logger.debug('SubscriptionPage', 'Subscription submission success', res.data);
    const rd = res.data?.response ?? res.data;

    // PhonePe redirect
    if (rd?.url || rd?.paymentUrl) {
      const paymentUrl = rd?.url || rd?.paymentUrl;
      const phonePeBody = rd?.body || rd?.payload || '';
      router.push({ pathname: '/phonepe_webview', params: { url: paymentUrl, body: phonePeBody } });
      return;
    }

    // Parse ResponsePaymentDetails and open PAYMENT DETAILS modal
    const details = rd?.paymentDetails ?? rd?.responsePaymentDetails ?? rd;
    const subscriptionId = String(rd?.subscriptionId ?? rd?.id ?? '');
    setPendingSubscriptionId(subscriptionId);
    setPaymentDetails(details);

    // Auto-check wallet/cash if available
    const walletBal = Number(details?.walletBalance ?? details?.wallet_balance ?? 0);
    const cashBal = Number(details?.myCashLimit ?? details?.my_cash_limit ?? details?.cashBalance ?? 0);
    setUseWalletBalance(walletBal > 0);
    setUseMyCash(cashBal > 0);
    setPaymentDetailsVisible(true);
  };

  /** Compute final payable amount from payment details + checkbox state */
  const computeFinalPayable = useCallback((details: any, useWallet: boolean, useCash: boolean) => {
    const total = Number(details?.amountWithTax ?? details?.amount_with_tax ?? details?.totalAmount ?? details?.total ?? 0);
    const wallet = Number(details?.walletBalance ?? details?.wallet_balance ?? 0);
    const cash = Number(details?.myCashLimit ?? details?.my_cash_limit ?? details?.cashBalance ?? 0);
    let payable = total;
    if (useWallet) payable -= wallet;
    if (useCash) payable -= cash;
    return Math.max(0, payable);
  }, []);

  /** CONTINUE pressed — pay entirely from wallet/cash */
  const handlePayFromWalletAndCash = async () => {
    if (!pendingSubscriptionId) return;
    setBusy(true);
    setPaymentDetailsVisible(false);
    const walletFlag = useWalletBalance;
    const cashFlag = useMyCash;
    const res = await subscriptionApi.payByWallet({
      body: { cashFlag, walletFlag, subscriptionId: pendingSubscriptionId },
      authToken: authToken!,
    });
    setBusy(false);
    if (res.success) {
      setWalletSuccessVisible(true);
    } else {
      Alert.alert('Payment Failed', res.error || 'Failed to complete payment.');
    }
  };

  /** PAY pressed — show gateway selection */
  const handleShowPaymentOptions = async (walletFlag: boolean, cashFlag: boolean) => {
    setPendingWalletFlag(walletFlag);
    setPendingCashFlag(cashFlag);
    setPaymentDetailsVisible(false);

    const gateways = await appConfigService.getPaymentGateways();
    const options = (Array.isArray(gateways) ? gateways : []).map((g: any) => ({
      id: String(g?.paymentGatewayId ?? g?.id ?? g?.name ?? ''),
      label: String(g?.paymentGatewayName ?? g?.name ?? ''),
      description: String(g?.paymentGatewayDescription ?? g?.description ?? ''),
    })).filter((o) => o.label);

    if (options.length === 1) {
      // Skip gateway sheet, go directly
      await handleGatewaySelection(options[0], walletFlag, cashFlag);
      return;
    }

    setGatewayOptions(options);
    setSelectedGatewayId(options[0]?.id ?? '');
    setGatewayModalVisible(true);
  };

  /** Gateway tapped */
  const handleGatewaySelection = async (
    option: { id: string; label: string; description?: string },
    walletFlag?: boolean,
    cashFlag?: boolean,
  ) => {
    setGatewayModalVisible(false);
    const wFlag = walletFlag ?? pendingWalletFlag;
    const cFlag = cashFlag ?? pendingCashFlag;
    const name = option.label.toLowerCase();

    if (name.includes('razorpay')) {
      await processRazorpayPayment(wFlag, cFlag);
    } else if (name.includes('phonepe')) {
      Alert.alert('Coming Soon', 'PhonePe payment coming soon.');
    } else {
      Alert.alert('Coming Soon', `${option.label} payment coming soon.`);
    }
  };

  /** Razorpay flow: Step 7b + 7c */
  const processRazorpayPayment = async (walletFlag: boolean, cashFlag: boolean) => {
    if (!pendingSubscriptionId) return;
    setBusy(true);

    // Step 7b — Get Razorpay order
    const orderRes = await subscriptionApi.getSubscriptionRazorpayOrder({
      body: { cashFlag, walletFlag, subscriptionId: pendingSubscriptionId },
      authToken: authToken!,
    });
    setBusy(false);

    if (!orderRes.success) {
      Alert.alert('Payment Error', orderRes.error || 'Failed to create payment order.');
      return;
    }

    const orderData = orderRes.data?.response ?? orderRes.data;

    // Step 7c — Open Razorpay SDK
    const result = await launchRazorpay(orderData);

    if (result.ok && result.response) {
      setBusy(true);
      const successRes = await subscriptionApi.subscriptionPaymentSuccess({
        body: {
          orderId: result.response.razorpay_order_id ?? orderData?.orderId ?? '',
          paymentId: result.response.razorpay_payment_id ?? '',
          signature: result.response.razorpay_signature ?? '',
        },
        authToken: authToken!,
      });
      setBusy(false);
      setPaymentStatusSuccess(successRes.success);
      setPaymentStatusVisible(true);
    } else {
      setBusy(true);
      await subscriptionApi.subscriptionPaymentFail({ authToken: authToken! });
      setBusy(false);
      setPaymentStatusSuccess(false);
      setPaymentStatusVisible(true);
    }
  };

  const parseDashedDate = (dStr: string) => {
    // YYYY-MM-DD format parser
    const [y, m, d] = dStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const renderCalendar = () => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));

    const serverStart = initialAllowedDate ? new Date(initialAllowedDate) : new Date();
    serverStart.setHours(0, 0, 0, 0);

    const limitDays = maxDays || minLimit || 30;
    let serverEnd = new Date(serverStart);
    if (pickerType === 'end' && startDate && deliveryMode) {
      serverEnd = getMinEndDate(startDate, deliveryMode, limitDays);
    } else {
      serverEnd.setDate(serverEnd.getDate() + limitDays);
    }
    serverEnd.setHours(23, 59, 59, 999);

    return (
      <View style={styles.calGrid}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={`${d}-${i}`} style={[styles.calWeekDay]}>{d}</Text>)}
        {days.map((date, idx) => {
          if (!date) return <View key={`b-${idx}`} style={styles.calDay} />;
          const dStr = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
          let isSelected = deliveryMode === 'custom' ? tempSelectedDates.includes(dStr) : tempCalendarDate === dStr;
          const isToday = new Date().toDateString() === date.toDateString();

          const minAllowed = (pickerType === 'end' && startDate && deliveryMode) ? getMinEndDate(startDate, deliveryMode, minLimit) : serverStart;
          let disabled = date.getTime() < minAllowed.getTime() || date.getTime() > serverEnd.getTime();
          if (deliveryMode === 'weekdays' && (date.getDay() === 0 || date.getDay() === 6)) disabled = true;
          if (deliveryMode === 'weekend' && (date.getDay() !== 0 && date.getDay() !== 6)) disabled = true;

          return (
            <TouchableOpacity
              key={dStr}
              disabled={disabled}
              style={[
                styles.calDay,
                isSelected && { backgroundColor: ht.primary, borderRadius: 5 },
                !isSelected && isToday && { borderWidth: 1, borderColor: '#E53935', borderRadius: 5 }
              ]}
              onPress={() => onDateClickInCalendar(dStr)}
            >
              <Text style={[
                styles.calDayText,
                isSelected && { color: ht.toolbarText },
                disabled && { color: '#ccc' },
                !isSelected && isToday && { color: '#E53935', fontWeight: '800' }
              ]}>{date.getDate()}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const previewAmountVal = Number(previewData?.response?.amountWithTaxOther ?? previewData?.response?.TOTALAMOUNT ?? previewData?.response?.totalAmount ?? 0);
  const isDeliverySlotSelect = (selectedSlots || []).length > 0;
  const slotAllocationValid = !useSlotBasedQuantity || (!isDeliverySlotSelect ? true : slotAllocationSum === quantity);
  const payableAmountVal = Math.max(0, previewAmountVal - (couponDiscount || 0));
  // Button appears when preview exists and a delivery slot is selected
  const canProceed = !!previewData && isDeliverySlotSelect && !!startDate && slotAllocationValid;

  return (
    <View style={[styles.container, { backgroundColor: '#fdfdfd' }]}>
      <Stack.Screen options={{
        title: pName,
        headerStyle: { backgroundColor: ht.primary },
        headerTintColor: ht.toolbarText,
        headerLeft: () => (
          <TouchableOpacity onPress={() => router.back()} style={{ padding: 8 }}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={ht.toolbarText} />
          </TouchableOpacity>
        )
      }} />

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 90}
      >
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={ht.primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Subscription Type */}
            <Text style={styles.sectionHeading}>Subscription Type</Text>
            <View style={styles.typeCard}>
              <TouchableOpacity onPress={() => refreshSubscriptionType('Prepaid')} style={[styles.typeRow, { borderBottomWidth: 1, borderBottomColor: '#eee' }]}>
                <View style={[styles.radio, { borderColor: subscriptionType === 'prepaid' ? ht.primary : '#ccc' }]}>
                  {subscriptionType === 'prepaid' && <View style={[styles.radioInner, { backgroundColor: ht.primary }]} />}
                </View>
                <Text style={styles.typeLabel}>Prepaid</Text>
                <Text style={styles.typePrice}>₹ {pPrepaid}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => refreshSubscriptionType('Postpaid')} style={styles.typeRow}>
                <View style={[styles.radio, { borderColor: subscriptionType === 'postpaid' ? ht.primary : '#ccc' }]}>
                  {subscriptionType === 'postpaid' && <View style={[styles.radioInner, { backgroundColor: ht.primary }]} />}
                </View>
                <Text style={styles.typeLabel}>PostPaid</Text>
                <Text style={styles.typePrice}>₹ {pPostpaid}</Text>
              </TouchableOpacity>
            </View>

            {/* Product Card */}
            <View style={styles.pCard}>
              <Image source={{ uri: pImg }} style={styles.pImg} />
              <View style={styles.pInfo}>
                <Text style={styles.pName} numberOfLines={2}>{pName}</Text>
                <Text style={styles.pUnit}>{pUnit}</Text>
                <Text style={styles.pPriceLabel}>Subscription Price: <Text style={{ fontWeight: '700' }}>₹{subscriptionType === 'prepaid' ? pPrepaid : pPostpaid}</Text></Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity onPress={() => {
                  if (!useSlotBasedQuantity && (!startDate || (selectedSlots || []).length === 0)) { Alert.alert('Required', 'Please select a start date and slot first.'); return; }
                  const min = getMinQty();
                  if (quantity > min) {
                    const q = quantity - 1;
                    setQuantity(q);
                    if (useSlotBasedQuantity) {
                      setSlotQtyById((prev) => normalizeSlotAllocations((selectedSlots || []).map(String), q, prev, (selectedSlots || [])[0]));
                    }
                    if (startDate && (selectedSlots || []).length > 0) {
                      triggerPreview(startDate, endDate, selectedSlots, totalDays, q);
                    }
                  } else {
                    Alert.alert('Limit Reached', `Quantity must be ${min}`);
                  }
                }}><Ionicons name="remove-circle-outline" size={28} color={ht.primary} /></TouchableOpacity>
                <Text style={styles.qtyVal}>{quantity}</Text>
                <TouchableOpacity onPress={() => {
                  if (!useSlotBasedQuantity && (!startDate || (selectedSlots || []).length === 0)) { Alert.alert('Required', 'Please select a start date and slot first.'); return; }
                  const max = getMaxQty();
                  if (quantity < max) {
                    const q = quantity + 1;
                    setQuantity(q);
                    if (useSlotBasedQuantity) {
                      setSlotQtyById((prev) => normalizeSlotAllocations((selectedSlots || []).map(String), q, prev, (selectedSlots || [])[0]));
                    }
                    if (startDate && (selectedSlots || []).length > 0) {
                      triggerPreview(startDate, endDate, selectedSlots, totalDays, q);
                    }
                  } else {
                    Alert.alert('Limit Reached', 'You reached max quantity');
                  }
                }}><Ionicons name="add-circle-outline" size={28} color={ht.primary} /></TouchableOpacity>
              </View>
            </View>

            {/* Schedule */}
            <View style={{ alignItems: 'center', marginTop: 24 }}>
              <Text style={styles.scheduleTitle}>Subscription Schedule</Text>
              <Text style={styles.scheduleSub}>Subscribe to minimum {minLimit} days</Text>
            </View>

            <View style={styles.scheduleGridContainer}>
              <View style={styles.scheduleGrid}>
                {initialData?.response?.subscriptionModeList?.map((m: any) => {
                  const stateMode = mapModeToState(m.subscriptionModeName);
                  const isSelected = deliveryMode === stateMode;
                  return (
                    <TouchableOpacity key={m.subscriptionModeName} onPress={() => onModeClick(m.subscriptionModeName)} style={[styles.scheduleItem, isSelected && { backgroundColor: '#E64A19', borderColor: '#E64A19' }]}>
                      <Text style={[styles.scheduleText, isSelected && { color: '#fff', fontWeight: '700' }]}>{m.subscriptionModeName}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {deliveryMode && (
                <View style={styles.dateSelectionContainer}>
                  <TouchableOpacity style={[styles.dateInputCard, { borderColor: ht.primary }]} onPress={() => { setPickerType('start'); setTempCalendarDate(startDate); setTempSelectedDates(selectedDates); setCalendarVisible(true); }}>
                    <View style={styles.dateLabelRow}>
                      <Text style={styles.dateLabel}>Subscription Start Date</Text>
                      <Ionicons name="calendar" size={24} color={ht.primary} />
                    </View>
                    <Text style={styles.dateValText}>{startDate ? formatForUI(startDate) : 'Select Start Date'}</Text>
                  </TouchableOpacity>

                  <View style={[styles.endDateCard, { borderColor: ht.primary }]}>
                    <TouchableOpacity style={styles.dateLabelRow} onPress={() => { setPickerType('end'); setTempCalendarDate(endDate); setTempSelectedDates(selectedDates); setCalendarVisible(true); }}>
                      <Text style={styles.dateLabel}>Subscription End Date</Text>
                      <Ionicons name="calendar" size={24} color={ht.primary} />
                    </TouchableOpacity>
                    <Text style={styles.dateValText}>{endDate ? formatForUI(endDate) : 'Select End Date'}</Text>

                    <Text style={styles.orDivider}>---OR---</Text>

                    <View style={styles.totalDaysSection}>
                      <Text style={styles.dateLabel}>Total Days</Text>
                      <View style={styles.stepperAlt}>
                        <TouchableOpacity onPress={() => {
                          if (!startDate || (selectedSlots || []).length === 0) { Alert.alert('Required', 'Please select a start date and slot first.'); return; }
                          const next = Math.max(minLimit, totalDays - 1);
                          setTotalDays(next);
                          const autoEndDate = deliveryMode ? getEndDateByDeliveries(startDate, deliveryMode, next) : endDate;
                          setEndDate(autoEndDate);
                          triggerPreview(startDate, autoEndDate, selectedSlots, next, quantity, couponCode, false);
                        }}><Ionicons name="remove-circle-outline" size={32} color={ht.primary} /></TouchableOpacity>
                        <View style={styles.totalDaysInput}>
                          <TextInput
                            style={[styles.totalDaysVal, { textAlign: 'center', width: '100%' }]}
                            keyboardType="numeric"
                            value={String(totalDays)}
                            onChangeText={(val) => {
                              const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
                              setTotalDays(isNaN(num) ? 0 : num);
                            }}
                            onEndEditing={() => {
                              if (!startDate || (selectedSlots || []).length === 0) {
                                Alert.alert('Required', 'Please select a start date and slot first.');
                                setTotalDays(minLimit);
                                return;
                              }
                              let next = totalDays;
                              if (next < minLimit) next = minLimit;
                              if (next > maxDays) next = maxDays;
                              setTotalDays(next);
                              const autoEndDate = deliveryMode ? getEndDateByDeliveries(startDate, deliveryMode, next) : endDate;
                              setEndDate(autoEndDate);
                              triggerPreview(startDate, autoEndDate, selectedSlots, next, quantity, couponCode, false);
                            }}
                          />
                        </View>
                        <TouchableOpacity onPress={() => {
                          if (!startDate || (selectedSlots || []).length === 0) { Alert.alert('Required', 'Please select a start date and slot first.'); return; }
                          const next = Math.min(maxDays, totalDays + 1);
                          setTotalDays(next);
                          const autoEndDate = deliveryMode ? getEndDateByDeliveries(startDate, deliveryMode, next) : endDate;
                          setEndDate(autoEndDate);
                          triggerPreview(startDate, autoEndDate, selectedSlots, next, quantity, couponCode, false);
                        }}><Ionicons name="add-circle-outline" size={32} color={ht.primary} /></TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Slots */}
            {deliverySlotList.length > 0 && (
              <>
                <View style={styles.slotTitleRow}>
                  <Text style={[styles.sectionHeading]}>Delivery Slot</Text>
                  {useSlotBasedQuantity && (
                    <View style={[styles.slotTotalBadge, slotAllocationValid ? styles.slotTotalBadgeOk : styles.slotTotalBadgeWarn]}>
                      <Text style={[styles.slotTotalBadgeText, !slotAllocationValid && styles.slotTotalBadgeTextWarn]}>
                        {slotAllocationSum}/{quantity}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={[styles.slotSection, { borderColor: ht.primary }]}>
                  <View style={styles.slotGrid}>
                    {deliverySlotList.map(s => (
                      <TouchableOpacity
                        key={s.deliverySlotId}
                        activeOpacity={0.85}
                        style={[styles.slotItem, s.isChecked && { ...styles.slotItemChecked, borderColor: ht.primary }]}
                        onPress={() => {
                          const next = deliverySlotList.map((x: any) =>
                            x.deliverySlotId === s.deliverySlotId ? { ...x, isChecked: !x.isChecked } : x
                          );
                          setDeliverySlotList(next);
                          const selected = next.filter((x: any) => x.isChecked).map((x: any) => x.deliverySlotId);
                          setSelectedSlots(selected);
                          if (useSlotBasedQuantity) {
                            setSlotQtyById((prev) => normalizeSlotAllocations(selected.map(String), quantity, prev, String(s.deliverySlotId)));
                          } else {
                            setSlotQtyById({});
                          }
                          if (!selected.length) {
                            setPreviewData(null);
                            return;
                          }
                          triggerPreview(startDate, endDate, selected, totalDays);
                        }}
                      >
                        <View style={styles.slotItemContent}>
                          <View style={styles.slotTopRow}>
                            <Text style={[styles.slotText, s.isChecked && styles.slotTextChecked]} numberOfLines={1}>
                              {s.deliverySlotName}
                            </Text>
                            {/* Checkbox on the right */}
                            <View style={[styles.checkboxBox, s.isChecked && { ...styles.checkboxBoxChecked, backgroundColor: ht.primary }]}>
                              {s.isChecked ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
                            </View>
                          </View>
                          {useSlotBasedQuantity && s.isChecked && (
                            <View style={styles.slotQtyRow}>
                              <TouchableOpacity
                                onPress={(e) => { e.stopPropagation?.(); adjustSlotQuantity(String(s.deliverySlotId), -1); }}
                                style={[styles.slotQtyBtn, (slotQtyById[String(s.deliverySlotId)] ?? 0) <= 0 && styles.slotQtyBtnDisabled]}
                              >
                                <Ionicons name="remove" size={16} color={(slotQtyById[String(s.deliverySlotId)] ?? 0) <= 0 ? '#9e9e9e' : '#1b5e20'} />
                              </TouchableOpacity>
                              <Text style={styles.slotQtyVal}>{slotQtyById[String(s.deliverySlotId)] ?? 0}</Text>
                              <TouchableOpacity
                                onPress={(e) => { e.stopPropagation?.(); adjustSlotQuantity(String(s.deliverySlotId), 1); }}
                                style={styles.slotQtyBtn}
                              >
                                <Ionicons name="add" size={16} color="#1b5e20" />
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {useSlotBasedQuantity && (selectedSlots || []).length > 0 && slotAllocationSum !== quantity && (
                    <Text style={styles.slotAllocError}>
                      Please distribute total quantity {quantity} across selected slots. Current total: {slotAllocationSum}.
                    </Text>
                  )}
                </View>
              </>
            )}

            {previewData && (
              <>

                <Text style={styles.sectionHeading}>Order Summary</Text>
                <View style={[styles.summaryCard, { borderColor: ht.primary }]}>
                  <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Start Date</Text><Text style={styles.summaryVal}>{previewData.response.scheduleStartDate || formatForUI(startDate)}</Text></View>
                  <View style={styles.summaryRow}><Text style={styles.summaryLabel}>End Date</Text><Text style={styles.summaryVal}>{previewData.response.scheduleEndDate || formatForUI(endDate)}</Text></View>
                  <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Delivery Slot</Text><Text style={styles.summaryVal}>{(deliverySlotList.filter(s => (selectedSlots || []).includes(s.deliverySlotId)).map(s => s.deliverySlotName)).join(', ')}</Text></View>
                  <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Total Days</Text><Text style={styles.summaryVal}>{totalDays}</Text></View>
                  <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Total Quantity</Text><Text style={styles.summaryVal}>{quantity} × {totalDays} = {quantity * totalDays}</Text></View>
                  {couponDiscount > 0 && (
                    <View style={[styles.summaryRow, styles.summaryRowBorder]}>
                      <Text style={[styles.summaryLabel, styles.summaryTotalLabel]}>Coupon Discount</Text>
                      <Text style={[styles.summaryVal, { color: '#d32f2f' }]}>-₹{couponDiscount}</Text>
                    </View>
                  )}
                  <View style={[styles.summaryRow, styles.summaryRowBorder]}>
                    <Text style={[styles.summaryLabel, styles.summaryTotalLabel]}>Total Amount</Text>
                    <Text style={[styles.summaryVal, styles.summaryTotalValue]}>₹{payableAmountVal}</Text>
                  </View>
                  {couponDiscount > 0 && (
                    <Text style={styles.savedNote}>You Saved ₹{couponDiscount}</Text>
                  )}
                  <Text style={styles.taxNote}>(Including Taxes)</Text>
                </View>
              </>

            )}


            {/* Coupons */}
            <Text style={styles.sectionHeading}>Apply Coupon</Text>
            <View style={styles.couponCard}>
              <View style={styles.couponInputRow}>
                <TextInput placeholder="Enter your Coupon Code" placeholderTextColor="#aaa" style={styles.couponInput} value={couponCode} onChangeText={setCouponCode} />
                <TouchableOpacity
                  style={styles.applyBtn}
                  onPress={() => {
                    if (selectedCoupon && couponCode === selectedCoupon.couponsCode) {
                      void removeCoupon(true);
                      return;
                    }
                    void applyCoupon(couponCode);
                  }}
                >
                  <Text style={styles.applyBtnText}>{selectedCoupon && couponCode === selectedCoupon.couponsCode ? 'REMOVE' : 'APPLY'}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.couponFooter}>
                <Text style={styles.availableText}>Available Coupons</Text>
                <TouchableOpacity onPress={() => setShowCoupons(!showCoupons)}><Text style={[styles.viewMore, { color: ht.primary }]}>{showCoupons ? 'Hide More' : 'View More'}</Text></TouchableOpacity>
              </View>
              {showCoupons && (
                <View style={styles.couponList}>
                  {couponsLoading ? (
                    <View style={{ paddingVertical: 10 }}><ActivityIndicator size="small" color={ht.primary} /></View>
                  ) : (
                    availableCoupons.map((c: ActiveCoupon) => {
                      const isApplied = selectedCoupon?.couponsId === c.couponsId;
                      const expired = isCouponExpired(c);
                      const totalAmount = Number(previewData?.response?.amountWithTaxOther ?? previewData?.response?.TOTALAMOUNT ?? previewData?.response?.totalAmount ?? 0);
                      const invalidReason = previewData ? getCouponInvalidReason(totalAmount, c) : null;
                      const disabled = expired || !!invalidReason;
                      const isExpanded = expandedCouponId === c.couponsId;

                      return (
                        <View key={String(c.couponsId)} style={[styles.couponItem, isApplied && styles.couponItemApplied, disabled && { opacity: 0.6 }]}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.couponItemCode}>{c.couponsName} ({c.couponsCode})</Text>
                            <Text style={styles.couponItemDesc}>{c.couponsDescription || 'Apply to save on your order'}</Text>
                            <TouchableOpacity onPress={() => setExpandedCouponId(isExpanded ? null : c.couponsId)}>
                              <Text style={[styles.couponMoreText, { color: ht.primary }]}>{isExpanded ? 'Hide Details' : 'View Details'}</Text>
                            </TouchableOpacity>
                            {isExpanded && (
                              <View style={styles.couponDetails}>
                                {!!c.couponsValidEnd && <Text style={styles.couponDetailText}>Valid till: {c.couponsValidEnd}</Text>}
                                {!!c.couponMinAmt && <Text style={styles.couponDetailText}>Min order: ₹{c.couponMinAmt}</Text>}
                                {!!c.couponMaxAmt && <Text style={styles.couponDetailText}>Max discount: ₹{c.couponMaxAmt}</Text>}
                                <Text style={styles.couponDetailText}>
                                  Offer: {c.couponsPercentageEnabled ? `${c.couponOfferPercentage || 0}%` : `₹${c.couponsAmount || 0}`}
                                </Text>
                                {Number(c.couponsDeliverySlotId ?? 0) > 0 && (
                                  <Text style={styles.couponDetailText}>Slot restricted</Text>
                                )}
                                {disabled && invalidReason && (
                                  <Text style={[styles.couponDetailText, { color: '#d32f2f' }]}>{invalidReason}</Text>
                                )}
                                {expired && (
                                  <Text style={[styles.couponDetailText, { color: '#d32f2f' }]}>Expired</Text>
                                )}
                              </View>
                            )}
                          </View>
                          <TouchableOpacity
                            style={[styles.couponApplyMini, isApplied && styles.couponRemoveMini]}
                            disabled={disabled && !isApplied}
                            onPress={() => {
                              if (isApplied) {
                                void removeCoupon(true);
                              } else {
                                void applyCouponFromList(c);
                              }
                            }}
                          >
                            <Text style={styles.couponApplyMiniText}>{isApplied ? 'Remove' : 'Apply'}</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })
                  )}
                </View>
              )}
            </View>

            {/* Address */}
            {/* <View style={styles.addrSection}>
            <View style={styles.addrHeader}>
              <Text style={styles.sectionHeading}>Delivery Address</Text>
              <TouchableOpacity onPress={() => navigation.navigate('home', { screen: 'Profile' })}><Text style={[styles.addrChange, { color: ht.accent }]}>CHANGE</Text></TouchableOpacity>
            </View>
            <View style={styles.addrCard}>
              <Text style={styles.addrName}>{address?.name || address?.addressTag || 'Home'}</Text>
              <Text style={styles.addrText}>
                {address ? `${address.flatNumber ? address.flatNumber + ', ' : ''}${address.apartmentName ? address.apartmentName + ', ' : ''}${address.locality || ''} ${address.pinCode || ''}` : 'Please select a delivery address'}
              </Text>
            </View>
          </View> */}

            <View style={{ height: 120 }} />
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      {/* Footer */}
      {canProceed && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12, backgroundColor: ht.primary }]}>
          <View style={styles.footerRow}>
            {/* Left: start label + date + amount */}
            <View style={styles.footerLeft}>
              <Text style={styles.footerLabel}>
                Subscription Start {startDate ? formatForUI(startDate) : formatForUI(previewData?.response?.scheduleStartDate || '')}
              </Text>
              <Text style={styles.footerAmount}>₹ {payableAmountVal.toFixed(2)}</Text>
            </View>
            {/* Right: yellow START SUBSCRIPTION button */}
            <TouchableOpacity onPress={handleStartSubscriptionClick} style={styles.confirmBtnFooter}>
              <Text style={styles.confirmBtnFooterText}>START{'\n'}SUBSCRIPTION</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Calendar Modal */}
      <Modal visible={calendarVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.calCard}>
            <View style={[styles.calHeader, { backgroundColor: ht.primary }]}>
              <View style={styles.calHeaderTop}>
                <Text style={styles.calHint}>Select date</Text>
                <Ionicons name="pencil" size={20} color="#fff" />
              </View>
              <Text style={styles.calSelectedDate}>
                {pickerType === 'start' ? (startDate ? formatForUI(startDate) : 'Select Date') : (endDate ? formatForUI(endDate) : 'Select Date')}
              </Text>
            </View>
            <View style={styles.calMonthRow}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.calMonthText}>{viewMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</Text>
                <Ionicons name="caret-down" size={14} color="#666" style={{ marginLeft: 4 }} />
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', gap: 24 }}>
                <TouchableOpacity onPress={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}><Ionicons name="chevron-back" size={20} color="#666" /></TouchableOpacity>
                <TouchableOpacity onPress={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}><Ionicons name="chevron-forward" size={20} color="#666" /></TouchableOpacity>
              </View>
            </View>
            {renderCalendar()}
            <View style={styles.calActions}>
              <TouchableOpacity onPress={() => setCalendarVisible(false)}><Text style={[styles.calActionText, { color: ht.primary }]}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity onPress={onCalendarOk}><Text style={[styles.calActionText, { color: ht.primary }]}>OK</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {busy && <View style={styles.busyOverlay}><ActivityIndicator size="large" color="#fff" /></View>}

      {/* ── PAYMENT DETAILS MODAL ── */}
      <Modal
        visible={paymentDetailsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPaymentDetailsVisible(false)}
      >
        <View style={styles.pdScrim}>
          <View style={styles.pdSheet}>
            {/* Green header */}
            <View style={[styles.pdHeader, { backgroundColor: ht.primary }]}>
              <Text style={styles.pdHeaderText}>PAYMENT DETAILS</Text>
            </View>

            <ScrollView style={styles.pdScroll} contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
              {/* Subscription Type */}
              {(() => {
                const slotNames = deliverySlotList
                  .filter((s) => (selectedSlots || []).includes(s.deliverySlotId))
                  .map((s) => s.deliverySlotName)
                  .join(', ');
                const modeName = deliveryMode
                  ? initialData?.response?.subscriptionModeList?.find(
                    (m: any) => mapModeToState(m.subscriptionModeName) === deliveryMode
                  )?.subscriptionModeName ?? deliveryMode
                  : '';
                return (
                  <View style={styles.pdRow}>
                    <Text style={styles.pdLabel}>Subscription Type</Text>
                    <Text style={styles.pdVal}>{modeName}{slotNames ? `/${slotNames}` : ''}</Text>
                  </View>
                );
              })()}

              <View style={styles.pdRow}>
                <Text style={styles.pdLabel}>Subscription Start Date</Text>
                <Text style={styles.pdVal}>{formatForUI(startDate)}</Text>
              </View>
              <View style={styles.pdRow}>
                <Text style={styles.pdLabel}>Subscription End Date</Text>
                <Text style={styles.pdVal}>{formatForUI(endDate)}</Text>
              </View>
              <View style={styles.pdRow}>
                <Text style={styles.pdLabel}>Total Days</Text>
                <Text style={styles.pdVal}>{totalDays}</Text>
              </View>

              {Number(paymentDetails?.taxAmount ?? paymentDetails?.tax_amount ?? 0) > 0 && (
                <View style={styles.pdRow}>
                  <Text style={styles.pdLabel}>Tax</Text>
                  <Text style={styles.pdVal}>₹ {Number(paymentDetails?.taxAmount ?? paymentDetails?.tax_amount ?? 0).toFixed(2)}</Text>
                </View>
              )}
              {Number(paymentDetails?.packingCharge ?? paymentDetails?.packing_charge ?? 0) > 0 && (
                <View style={styles.pdRow}>
                  <Text style={styles.pdLabel}>Packing Charges</Text>
                  <Text style={styles.pdVal}>₹ {Number(paymentDetails?.packingCharge ?? paymentDetails?.packing_charge ?? 0).toFixed(2)}</Text>
                </View>
              )}
              {Number(paymentDetails?.otherCharges ?? paymentDetails?.other_charges ?? 0) > 0 && (
                <View style={styles.pdRow}>
                  <Text style={styles.pdLabel}>Other Charges</Text>
                  <Text style={styles.pdVal}>₹ {Number(paymentDetails?.otherCharges ?? paymentDetails?.other_charges ?? 0).toFixed(2)}</Text>
                </View>
              )}
              {Number(paymentDetails?.deliveryCharges ?? paymentDetails?.delivery_charges ?? 0) > 0 && (
                <View style={styles.pdRow}>
                  <Text style={styles.pdLabel}>Delivery Charges</Text>
                  <Text style={styles.pdVal}>₹ {Number(paymentDetails?.deliveryCharges ?? paymentDetails?.delivery_charges ?? 0).toFixed(2)}</Text>
                </View>
              )}
              {Number(paymentDetails?.walletBalance ?? paymentDetails?.wallet_balance ?? 0) > 0 && (
                <View style={styles.pdRow}>
                  <Text style={styles.pdLabel}>Wallet Balance</Text>
                  <Text style={styles.pdVal}>₹ {Number(paymentDetails?.walletBalance ?? paymentDetails?.wallet_balance ?? 0).toFixed(2)}</Text>
                </View>
              )}
              {Number(paymentDetails?.myCashLimit ?? paymentDetails?.my_cash_limit ?? paymentDetails?.cashBalance ?? 0) > 0 && (
                <View style={styles.pdRow}>
                  <Text style={styles.pdLabel}>My Cash Balance</Text>
                  <Text style={styles.pdVal}>₹ {Number(paymentDetails?.myCashLimit ?? paymentDetails?.my_cash_limit ?? paymentDetails?.cashBalance ?? 0).toFixed(2)}</Text>
                </View>
              )}
              <View style={styles.pdRow}>
                <Text style={styles.pdLabel}>Sub Total</Text>
                <Text style={styles.pdVal}>₹ {Number(paymentDetails?.amount ?? paymentDetails?.subTotal ?? paymentDetails?.sub_total ?? 0).toFixed(2)}</Text>
              </View>
              {(paymentDetails?.couponName || paymentDetails?.coupon_name) && (
                <View style={styles.pdRow}>
                  <Text style={styles.pdLabel}>Coupon ({paymentDetails?.couponName ?? paymentDetails?.coupon_name})</Text>
                  <Text style={[styles.pdVal, { color: '#d32f2f' }]}>-₹ {Number(paymentDetails?.couponAmount ?? paymentDetails?.coupon_amount ?? 0).toFixed(2)}</Text>
                </View>
              )}
              <View style={[styles.pdRow, styles.pdRowBold]}>
                <Text style={styles.pdLabelBold}>Total</Text>
                <Text style={styles.pdValBold}>₹ {Number(paymentDetails?.amountWithTax ?? paymentDetails?.amount_with_tax ?? paymentDetails?.totalAmount ?? 0).toFixed(2)}</Text>
              </View>

              {/* Final payable amount */}
              <Text style={styles.pdPayable}>
                ₹ {computeFinalPayable(paymentDetails, useWalletBalance, useMyCash).toFixed(2)}
              </Text>

              {/* Use Wallet Balance checkbox */}
              {Number(paymentDetails?.walletBalance ?? paymentDetails?.wallet_balance ?? 0) > 0 && (
                <TouchableOpacity
                  style={styles.pdCheckRow}
                  onPress={() => setUseWalletBalance((v) => !v)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.pdCheckbox, useWalletBalance && styles.pdCheckboxChecked]}>
                    {useWalletBalance && <Ionicons name="checkmark" size={16} color="#fff" />}
                  </View>
                  <Text style={styles.pdCheckLabel}>Use Wallet Balance</Text>
                  <Text style={styles.pdCheckAmt}>₹ {Number(paymentDetails?.walletBalance ?? paymentDetails?.wallet_balance ?? 0).toFixed(2)}</Text>
                </TouchableOpacity>
              )}

              {/* Use My Cash checkbox */}
              {Number(paymentDetails?.myCashLimit ?? paymentDetails?.my_cash_limit ?? paymentDetails?.cashBalance ?? 0) > 0 && (
                <TouchableOpacity
                  style={styles.pdCheckRow}
                  onPress={() => setUseMyCash((v) => !v)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.pdCheckbox, useMyCash && styles.pdCheckboxChecked]}>
                    {useMyCash && <Ionicons name="checkmark" size={16} color="#fff" />}
                  </View>
                  <Text style={styles.pdCheckLabel}>Use My Cash</Text>
                  <Text style={styles.pdCheckAmt}>₹ {Number(paymentDetails?.myCashLimit ?? paymentDetails?.my_cash_limit ?? paymentDetails?.cashBalance ?? 0).toFixed(2)}</Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            {/* Footer buttons */}
            <View style={styles.pdFooter}>
              <TouchableOpacity
                style={[styles.pdBtn, styles.pdBtnCancel]}
                onPress={() => setPaymentDetailsVisible(false)}
              >
                <Text style={styles.pdBtnCancelText}>CANCEL</Text>
              </TouchableOpacity>
              {computeFinalPayable(paymentDetails, useWalletBalance, useMyCash) <= 0 ? (
                <TouchableOpacity
                  style={[styles.pdBtn, styles.pdBtnContinue]}
                  onPress={handlePayFromWalletAndCash}
                >
                  <Text style={styles.pdBtnContinueText}>CONTINUE</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.pdBtn, styles.pdBtnContinue]}
                  onPress={() => handleShowPaymentOptions(useWalletBalance, useMyCash)}
                >
                  <Text style={styles.pdBtnContinueText}>PAY</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* ── GATEWAY SELECTION MODAL ── */}
      <PaymentGatewayModal
        visible={gatewayModalVisible}
        title="Select Payment Option"
        options={gatewayOptions}
        selectedId={selectedGatewayId}
        showContinue={true}
        continueText="CONTINUE"
        onClose={() => setGatewayModalVisible(false)}
        onSelect={(opt: { id: string; label: string; description?: string }) => setSelectedGatewayId(opt.id)}
        onContinue={() => {
          const selected = gatewayOptions.find((o) => o.id === selectedGatewayId);
          if (selected) void handleGatewaySelection(selected);
        }}
      />

      {/* ── WALLET SUCCESS MODAL ── */}
      <Modal
        visible={walletSuccessVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setWalletSuccessVisible(false)}
      >
        <View style={styles.pdScrim}>
          <View style={styles.pdSheet}>
            <View style={[styles.pdHeader, { backgroundColor: ht.primary }]}>
              <Text style={styles.pdHeaderText}>WALLET PAYMENT</Text>
            </View>
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={64} color={ht.primary} style={{ marginBottom: 12 }} />
              <Text style={styles.walletSuccessMsg}>subscription added successfully</Text>
            </View>
            <View style={styles.pdFooter}>
              <TouchableOpacity
                style={[styles.pdBtn, styles.pdBtnCancel]}
                onPress={() => { setWalletSuccessVisible(false); router.replace('/home'); }}
              >
                <Text style={styles.pdBtnCancelText}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.pdBtn, styles.pdBtnContinue]}
                onPress={() => {
                  setWalletSuccessVisible(false);
                  router.push('/home');
                }}
              >
                <Text style={styles.pdBtnContinueText}>VIEW</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── PAYMENT STATUS MODAL ── */}
      <PaymentStatusModal
        visible={paymentStatusVisible}
        success={paymentStatusSuccess}
        message={paymentStatusSuccess ? 'Payment Successful!' : 'Payment Failed. Please try again.'}
        dateText={new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
        onDone={() => {
          setPaymentStatusVisible(false);
          if (paymentStatusSuccess) router.replace('/home');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { flex: 1 },
  scrollPad: { padding: 10 },
  sectionHeading: { fontSize: 18, fontWeight: '700', color: '#111', marginTop: 5 },
  typeCard: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#ddd', overflow: 'hidden', elevation: 2 },
  typeRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  radioInner: { width: 12, height: 12, borderRadius: 6 },
  typeLabel: { fontSize: 16, fontWeight: '600', flex: 1, color: '#333' },
  typePrice: { fontSize: 16, fontWeight: '500', color: '#333' },
  pCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 12, marginTop: 16, borderWidth: 1, borderColor: '#ddd', elevation: 2, alignItems: 'center' },
  pImg: { width: 80, height: 80, borderRadius: 8 },
  pInfo: { flex: 1, marginLeft: 12 },
  pName: { fontSize: 15, fontWeight: '700', color: '#333' },
  pUnit: { fontSize: 13, color: '#666', marginVertical: 2 },
  pPriceLabel: { fontSize: 13, color: '#333' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyVal: { fontSize: 16, fontWeight: '700', color: '#333', minWidth: 20, textAlign: 'center' },
  scheduleTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
  scheduleSub: { fontSize: 14, color: '#666', marginTop: 4 },
  scheduleGridContainer: { backgroundColor: '#fff', borderRadius: 12, padding: 5, marginTop: 20, borderWidth: 1, borderColor: '#ddd', elevation: 2 },
  scheduleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  scheduleItem: { width: '31%', height: 42, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#eee', justifyContent: 'center', alignItems: 'center' },
  scheduleText: { fontSize: 12, color: '#333' },
  dateSelectionContainer: { marginTop: 24, gap: 16 },
  dateInputCard: { borderWidth: 1, borderRadius: 10, padding: 12 },
  endDateCard: { borderWidth: 1, borderRadius: 10, padding: 12 },
  dateLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateLabel: { fontSize: 15, color: '#333', fontWeight: '500' },
  dateValText: { fontSize: 16, fontWeight: '400', color: '#666', marginTop: 4 },
  orDivider: { textAlign: 'center', marginVertical: 12, color: '#666', fontWeight: '500' },
  totalDaysSection: {},
  stepperAlt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginTop: 12 },
  totalDaysInput: { width: 60, height: 48, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9f9f9' },
  totalDaysVal: { fontSize: 18, fontWeight: '600' },
  couponCard: { backgroundColor: '#fff', borderRadius: 5, padding: 10, borderWidth: 1, borderColor: '#ddd', marginTop: 10 },
  couponInputRow: { flexDirection: 'row', gap: 10 },
  couponInput: { flex: 1, height: 48, backgroundColor: '#f5f5f5', borderRadius: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: '#eee' },
  applyBtn: { backgroundColor: '#E64A19', paddingHorizontal: 20, borderRadius: 5, justifyContent: 'center' },
  applyBtnText: { color: '#fff', fontWeight: '800', fontSize: 14, lineHeight: 18 },
  couponFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  availableText: { fontSize: 14, fontWeight: '700', color: '#333', lineHeight: 18 },
  viewMore: { fontSize: 14, fontWeight: '700', lineHeight: 18 },
  couponList: { marginTop: 12, gap: 10 },
  couponItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fdf9f9', padding: 12, borderRadius: 5, borderWidth: 1, borderColor: '#f5eeee' },
  couponItemApplied: { borderColor: '#1b8d2d', backgroundColor: '#eef7ee' },
  couponItemCode: { fontSize: 15, fontWeight: '700', color: '#333', lineHeight: 20 },
  couponItemDesc: { fontSize: 13, color: '#666', marginTop: 2, lineHeight: 18 },
  couponMoreText: { marginTop: 8, fontSize: 12, fontWeight: '800', lineHeight: 16 },
  couponDetails: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#eee' },
  couponDetailText: { fontSize: 12, color: '#444', lineHeight: 16, marginTop: 2 },
  couponApplyMini: { backgroundColor: '#28a745', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 5 },
  couponRemoveMini: { backgroundColor: '#d32f2f' },
  couponApplyMiniText: { color: '#fff', fontWeight: '700', fontSize: 12, lineHeight: 16 },
  addrSection: { marginTop: 24 },
  addrHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addrChange: { fontSize: 14, fontWeight: '700', lineHeight: 18 },
  addrCard: { backgroundColor: '#fff', borderRadius: 5, padding: 16, borderWidth: 1, borderColor: '#ddd', marginTop: 8 },
  addrName: { fontSize: 16, fontWeight: '700', color: '#333', lineHeight: 20 },
  addrText: { fontSize: 14, color: '#666', marginTop: 4, lineHeight: 18 },
  slotTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5 },
  slotTotalBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 5, borderWidth: 1 },
  slotTotalBadgeOk: { backgroundColor: '#e8f5e9', borderColor: '#1b8d2d' },
  slotTotalBadgeWarn: { backgroundColor: '#fff3e0', borderColor: '#ef6c00' },
  slotTotalBadgeText: { color: '#1b5e20', fontSize: 12, fontWeight: '900', lineHeight: 16 },
  slotTotalBadgeTextWarn: { color: '#ef6c00' },
  slotSection: { marginTop: 10, borderWidth: 1, borderRadius: 5, backgroundColor: '#fff', padding: 10, borderColor: '#d3e9d2' },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotItem: { flex: 1, minWidth: '45%', minHeight: 52, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 5, backgroundColor: '#f8fbf5', borderWidth: 1.5, borderColor: '#dbe8d5' },
  slotItemChecked: { backgroundColor: '#edf8ee', elevation: 2 },
  slotItemContent: { flex: 1 },
  slotTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  slotText: { flex: 1, fontSize: 14, fontWeight: '800', color: '#244522', lineHeight: 18 },
  slotTextChecked: { color: '#0f3f11' },
  slotQtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12, gap: 12 },
  slotQtyBtn: { width: 28, height: 28, borderRadius: 6, borderWidth: 1, borderColor: '#b9d6bf', backgroundColor: '#f4fbf4', justifyContent: 'center', alignItems: 'center' },
  slotQtyBtnDisabled: { backgroundColor: '#f2f2f2', borderColor: '#dedede' },
  slotQtyVal: { minWidth: 24, textAlign: 'center', fontSize: 15, fontWeight: '900', color: '#1b5e20', lineHeight: 18 },
  slotAllocError: { marginTop: 10, color: '#d32f2f', fontSize: 12, fontWeight: '700', lineHeight: 16 },
  checkboxTapArea: { width: 34, height: 34, justifyContent: 'center', alignItems: 'center' },
  checkboxBox: { width: 24, height: 24, borderRadius: 4, backgroundColor: '#e6e6e6', justifyContent: 'center', alignItems: 'center' },
  checkboxBoxChecked: { backgroundColor: '#1b8d2d' },
  summaryCard: { marginTop: 10, padding: 10, borderRadius: 5, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#1b8d2d' },
  summaryTitle: { fontSize: 16, fontWeight: '700', marginBottom: 14, color: '#1b5e20', lineHeight: 20 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  summaryRowBorder: { borderTopWidth: 1, borderTopColor: '#e5e5e5', marginTop: 8, paddingTop: 12 },
  summaryLabel: { color: '#3c3c3c', fontSize: 14, lineHeight: 18 },
  summaryVal: { fontWeight: '700', color: '#111', fontSize: 14, lineHeight: 18 },
  summaryTotalLabel: { fontSize: 15, color: '#222', lineHeight: 20 },
  summaryTotalValue: { color: '#1b8d2d', fontSize: 18, lineHeight: 22 },
  savedNote: { marginTop: 6, color: '#1b5e20', fontSize: 12, fontWeight: '800', textAlign: 'right', lineHeight: 16 },
  taxNote: { marginTop: 8, color: '#d32f2f', fontSize: 12, textAlign: 'right', lineHeight: 16 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 16, paddingTop: 14, elevation: 10 },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  footerLeft: { flex: 1 },
  footerLabel: { color: '#e6f4e8', fontSize: 13, lineHeight: 18 },
  footerDate: { color: '#fff', fontWeight: '700', fontSize: 15, marginTop: 2, lineHeight: 20 },
  footerAmountContainer: { alignItems: 'flex-end' },
  footerAmount: { color: '#fff', fontSize: 22, fontWeight: '900', lineHeight: 28, marginTop: 2 },
  confirmBtnFooter: { minWidth: 130, minHeight: 60, borderRadius: 8, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffd500', paddingHorizontal: 14 },
  confirmBtnFooterText: { color: '#111', fontSize: 15, fontWeight: '900', lineHeight: 20, textAlign: 'center' },
  confirmBtn: { height: 54, borderRadius: 5, justifyContent: 'center', alignItems: 'center' },
  confirmBtnText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  calCard: { width: '85%', backgroundColor: '#fff', borderRadius: 5, overflow: 'hidden' },
  calHeader: { padding: 24 },
  calHeaderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  calHint: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600', letterSpacing: 1, lineHeight: 16 },
  calSelectedDate: { color: '#fff', fontSize: 32, fontWeight: '700', marginTop: 16, lineHeight: 36 },
  calMonthRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 20, paddingBottom: 10, alignItems: 'center' },
  calMonthText: { fontSize: 15, fontWeight: '700', color: '#333', lineHeight: 20 },
  calGrid: { paddingHorizontal: 24, paddingBottom: 16, flexDirection: 'row', flexWrap: 'wrap' },
  calWeekDay: { width: '14.28%', textAlign: 'center', fontSize: 12, fontWeight: '700', color: '#999', marginBottom: 16, lineHeight: 16 },
  calDay: { width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  calDayText: { fontSize: 14, fontWeight: '600', lineHeight: 18 },
  calActions: { flexDirection: 'row', justifyContent: 'flex-end', padding: 16, gap: 32 },
  calActionText: { fontSize: 14, fontWeight: '800' },
  busyOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },

  // Payment Details Modal styles
  pdScrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  pdSheet: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '90%', overflow: 'hidden' },
  pdHeader: { paddingVertical: 16, paddingHorizontal: 20, alignItems: 'center' },
  pdHeaderText: { color: '#fff', fontSize: 18, fontWeight: '900', letterSpacing: 0.5 },
  pdScroll: { flexShrink: 1 },
  pdRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#eee' },
  pdRowBold: { borderTopWidth: 1, borderTopColor: '#ddd', marginTop: 4 },
  pdLabel: { fontSize: 14, color: '#444', flex: 1 },
  pdVal: { fontSize: 14, fontWeight: '600', color: '#111', textAlign: 'right' },
  pdLabelBold: { fontSize: 15, fontWeight: '700', color: '#111', flex: 1 },
  pdValBold: { fontSize: 15, fontWeight: '900', color: '#111' },
  pdPayable: { fontSize: 28, fontWeight: '900', color: '#111', textAlign: 'center', paddingVertical: 16 },
  pdCheckRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  pdCheckbox: { width: 26, height: 26, borderRadius: 5, backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center' },
  pdCheckboxChecked: { backgroundColor: '#4CAF50' },
  pdCheckLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#222' },
  pdCheckAmt: { fontSize: 15, fontWeight: '700', color: '#111' },
  pdFooter: { flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#ddd', backgroundColor: '#fff' },
  pdBtn: { flex: 1, minHeight: 52, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  pdBtnCancel: { backgroundColor: '#E53935' },
  pdBtnContinue: { backgroundColor: '#FFC107' },
  pdBtnCancelText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  pdBtnContinueText: { color: '#111', fontWeight: '900', fontSize: 15 },

  // Gateway modal styles
  gatewayCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#ddd', padding: 16, marginBottom: 12, elevation: 1 },
  gatewayName: { fontSize: 16, fontWeight: '700', color: '#222' },
  gatewayDesc: { fontSize: 13, color: '#666', marginTop: 3 },

  // Wallet success
  walletSuccessMsg: { fontSize: 16, fontWeight: '700', color: '#333', textAlign: 'center' },
});
