import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Linking,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../components/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PaymentGatewayModal from '../components/PaymentGatewayModal';
import PaymentStatusModal from '../components/PaymentStatusModal';
import appConfigService from '../services/appConfigService';
import { cartApi, CartKind } from '../services/cartApi';
import { launchRazorpay } from '../services/paymentGatewayService';
import { logger } from '../src/services/logger/logger';
import { normalizeStoredUserSession } from '../utils/sessionHelpers';
import { getDeviceId, getPrefSessionId, getUserSession, setUserSession } from '../utils/sessionStorage';

type CartSegment = {
  label: string;
  kind: CartKind;
  raw: any;
};

type CartItemUI = {
  id: string;
  image: string;
  name: string;
  qty: string;
  price: string;
  total: string;
  metric: string;
  dateSlotText: string;
  prescriptionEnabled: boolean;
  raw: any;
};

type Summary = {
  productAmount: string;
  deliveryCharges: string;
  packingCharges: string;
  otherCharges: string;
  couponAmount: string;
  subTotal: string;
  total: string;
};

type CouponRowUI = {
  id: string;
  title: string;
  code: string;
  description: string;
  minOrderRaw: string;
};

type AppliedCoupon = {
  code: string;
  title?: string;
  description?: string;
  couponsPercentageEnabled?: boolean;
  couponOfferPercentage?: string;
  couponMaxAmt?: string;
  couponsAmount?: string;
  minOrderRaw?: string;
};

type PaymentGatewayUI = {
  id: string;
  name: string;
  desc: string;
};

const GREEN = '#4CAF50';
const YELLOW = '#FFCC33';
const COUPON_CODE_GREEN = '#4CAF50';
const BG = '#F9FAF5';
const CARD = '#EFEFEF';
const INPUT_FILL = '#F2F2F2';
const BORDER_LIGHT = '#D8D8D8';
const EMPTY_ICON_GREY = '#9E9E9E';
const EMPTY_SUBTITLE_GREY = '#888888';

function rootOf(data: any): any {
  return data?.response ?? data?.data?.response ?? data?.data ?? data ?? {};
}

function asArray(...values: any[]): any[] {
  for (const v of values) {
    if (Array.isArray(v)) return v;
  }
  return [];
}

function textOf(...values: any[]): string {
  for (const v of values) {
    if (v != null && String(v).trim().length > 0) return String(v);
  }
  return '';
}

function money(value: any): string {
  const raw = textOf(value, '0');
  const n = Number(String(raw).replace(/[^\d.-]/g, ''));
  if (Number.isFinite(n)) return `₹${n.toFixed(2)}`;
  return raw.startsWith('₹') ? raw : `₹${raw}`;
}

function segmentLabel(item: any): string {
  return textOf(
    item?.productOrderModeCartLabel,
    item?.productOrderModeName,
    item?.deliveryType,
    item?.cartType,
    item?.name,
    item?.label,
    item,
  );
}

function extractSegments(data: any): CartSegment[] {
  logger.debug('extractSegments', ' Input data:', data);
  const root = rootOf(data);
  logger.debug('extractSegments', ' Root:', root);
  const list = asArray(
    root.productOrderModeList,
    root.product_order_mode_list,
    root.productOrderModes,
    root.cartTypeList,
    root.cartTypes,
    root,
  );
  logger.debug('extractSegments', ' List extracted:', list);
  const segments = list
    .map((item) => {
      const label = segmentLabel(item);
      return { label, kind: cartApi.kindFromText(label), raw: item };
    })
    .filter((x) => x.label.length > 0);
  logger.debug('extractSegments', ' Final segments:', segments);
  return segments;
}

function extractCartItems(data: any): any[] {
  logger.debug('extractCartItems', ' Input data:', data);
  const root = rootOf(data);
  logger.debug('extractCartItems', ' Root:', root);
  logger.debug('extractCartItems', ' Root keys:', Object.keys(root));
  if (Array.isArray(root)) {
    logger.debug('extractCartItems', ' Root is array, returning directly');
    return root;
  }
  const list = asArray(
    root.cartItems,
    root.cart_items,
    root.cartItemList,
    root.cart_item_list,
    root.cartProductList,
    root.productCartList,
    root.listCartItems,
    root.productListItems,
    root.products,
    root.cartList,
    root.items,
    root.data,
  );
  logger.debug('extractCartItems', ' asArray returned:', list);
  if (list.length === 0) {
    logger.debug('extractCartItems', ' Empty list, checking all root properties:');
    logger.debug('Cart', '  root.cartItems:', root.cartItems);
    logger.debug('Cart', '  root.cart_items:', root.cart_items);
    logger.debug('Cart', '  root.cartItemList:', root.cartItemList);
    logger.debug('Cart', '  root.cart_item_list:', root.cart_item_list);
    logger.debug('Cart', '  root.cartProductList:', root.cartProductList);
    logger.debug('Cart', '  root.productCartList:', root.productCartList);
    logger.debug('Cart', '  root.products:', root.products);
    logger.debug('Cart', '  root.cartList:', root.cartList);
    logger.debug('Cart', '  root.items:', root.items);
    logger.debug('Cart', '  root.data:', root.data);
  }
  logger.debug('extractCartItems', ' Final list:', list);
  return list;
}

async function resolveCartSessionId(isGuest: boolean): Promise<string> {
  if (isGuest) return getDeviceId();
  const session = normalizeStoredUserSession(await getUserSession());
  return textOf(
    session?.sessionId,
    session?.usersID,
    session?.userId,
    await getPrefSessionId(),
    getDeviceId(),
  );
}

function buildDateSlotText(item: any): string {
  const pairs = asArray(item?.deliverySlotsWithDates, item?.deliverySlotDate, item?.slotWithDates);
  if (pairs.length) {
    return pairs.map((x) => `${textOf(x?.date, x?.deliveryDate)} (${textOf(x?.slotName, x?.deliverySlot)})`).join(', ');
  }
  const orderDates = asArray(item?.orderDates, item?.deliveryDates, item?.orderDate);
  const deliverySlots = asArray(item?.deliverySlotList, item?.deliverySlot, item?.slotList, item?.deliverySlots, item?.slotName, item?.deliverySlotName);
  if (orderDates.length) {
    return orderDates
      .map((date, idx) => {
        const slot = deliverySlots[idx] ?? deliverySlots[0];
        return `${date}${slot ? ` (${slot})` : ''}`;
      })
      .join(', ');
  }
  const days = asArray(item?.scheduleDeliveryDays, item?.deliveryDates);
  const slots = asArray(item?.deliverySlots);
  if (days.length) {
    return days.map((d, idx) => `${d}${slots[idx] ? ` (${slots[idx]})` : ''}`).join(', ');
  }
  const d = textOf(item?.deliveryDate, item?.orderDate, item?.scheduleDeliveryDate);
  const s = textOf(item?.deliverySlot, item?.slotName, item?.deliverySlotName);
  return d ? `${d}${s ? ` (${s})` : ''}` : '';
}

function extractFirstSlotDate(data: any, items: CartItemUI[]): { slot: string; date: string } {
  const root = rootOf(data);
  const fromPairs = asArray(root?.deliverySlotsWithDates, root?.deliverySlotDate, root?.slotWithDates);
  if (fromPairs.length) {
    const first = fromPairs[0] ?? {};
    return {
      slot: textOf(first?.slotName, first?.deliverySlot, first?.deliverySlotName),
      date: textOf(first?.date, first?.deliveryDate, first?.orderDate),
    };
  }
  const slot = textOf(
    root?.selectedSlot,
    root?.deliverySlot,
    root?.deliverySlotName,
    root?.slotName,
  );
  const date = textOf(
    root?.selectedDate,
    root?.deliveryDate,
    root?.orderDate,
    root?.scheduleDeliveryDate,
  );
  if (slot || date) return { slot, date };

  const firstItem = items[0]?.raw ?? {};
  const itemPairs = asArray(firstItem?.deliverySlotsWithDates, firstItem?.deliverySlotDate, firstItem?.slotWithDates);
  if (itemPairs.length) {
    const first = itemPairs[0] ?? {};
    return {
      slot: textOf(first?.slotName, first?.deliverySlot, first?.deliverySlotName),
      date: textOf(first?.date, first?.deliveryDate, first?.orderDate),
    };
  }
  const firstItemOrderDates = asArray(firstItem?.orderDates, firstItem?.deliveryDates, firstItem?.scheduleDeliveryDays);
  const firstItemSlotList = asArray(firstItem?.deliverySlotList, firstItem?.deliverySlots, firstItem?.slotList);
  return {
    slot: textOf(
      firstItem?.deliverySlot,
      firstItem?.deliverySlotName,
      firstItem?.slotName,
      firstItemSlotList[0],
    ),
    date: textOf(
      firstItem?.deliveryDate,
      firstItem?.orderDate,
      firstItem?.scheduleDeliveryDate,
      firstItemOrderDates[0],
    ),
  };
}

function toCartItemUI(item: any): CartItemUI {
  const qty = textOf(item?.quantity, item?.qty, item?.cartQuantity, '1');
  const price = textOf(item?.price, item?.productPrice, item?.productAmount, item?.amount, '0');
  const total = textOf(item?.totalAmount, item?.cartItemTotal, item?.productTotalAmount, Number(qty) * Number(price));
  return {
    id: textOf(item?.cartItemId, item?.id, item?.cartId, item?.productId),
    image: textOf(item?.imageUrl, item?.productImageUrl, item?.productImage, item?.imageURL, 'https://via.placeholder.com/120'),
    name: textOf(item?.productName, item?.name, item?.product?.name, 'Product'),
    qty,
    price,
    total,
    metric: [item?.netWeight ?? item?.productNetWeight, item?.metric ?? item?.productMetric].filter(Boolean).join(' '),
    dateSlotText: buildDateSlotText(item),
    prescriptionEnabled: item?.productPrescriptionEnabled === true,
    raw: item,
  };
}

function summaryFrom(data: any, items: CartItemUI[], appliedCouponData: AppliedCoupon | null): Summary {
  const root = rootOf(data);
  const paymentAmt = root.paymentAmt ?? root.paymentAmtData ?? {};

  const productAmtRaw = textOf(
    root.productAmount,
    root.productsTotal,
    root.productTotal,
    root.cartProductAmount,
    paymentAmt.AMOUNT,
    paymentAmt.AMOUNTWITHTAXONLY,
  );
  const fallbackProduct = items.reduce((sum, item) => {
    const val = Number(String(item.total).replace(/[^\d.-]/g, ''));
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  const productAmount = Number(productAmtRaw) || fallbackProduct;

  const delivery = Number(textOf(
    root.deliveryCharges,
    root.deliveryCharge,
    root.deliveryAmount,
    paymentAmt.DELIVERYCHARGES,
    paymentAmt.TOTALDELIVERYCHARGES,
    Array.isArray(paymentAmt.DELIVERYCHARGESLIST) ? paymentAmt.DELIVERYCHARGESLIST[0]?.deliveryCharge : null,
    '0',
  )) || 0;

  const packing = Number(textOf(root.packingCharges, root.packingCharge, paymentAmt.PACKINGCHARGES, '0')) || 0;
  const other = Number(textOf(root.otherCharges, root.otherCharge, paymentAmt.OTHERCHARGES, '0')) || 0;

  let couponAmount = Number(textOf(root.couponAmount, root.couponDiscount, paymentAmt.DISCOUNTAMOUNT, '0')) || 0;

  if (couponAmount === 0 && appliedCouponData) {
    if (appliedCouponData.couponsPercentageEnabled) {
      const percentage = Number(appliedCouponData.couponOfferPercentage ?? '0');
      let discount = (productAmount * percentage) / 100;
      const maxAmt = Number(appliedCouponData.couponMaxAmt ?? '0');
      if (maxAmt > 0 && discount > maxAmt) discount = maxAmt;
      couponAmount = discount;
    } else {
      couponAmount = Number(appliedCouponData.couponsAmount ?? '0');
    }
  }

  const computedTotal = productAmount + delivery + packing + other - couponAmount;

  // Only use API total if it's strictly less than our computed sum (meaning API already applied discount)
  // or if we have no local coupon data.
  const apiTotalRaw = textOf(
    root.total,
    root.totalAmount,
    root.paymentAmount,
    paymentAmt.TOTALAMOUNT,
    paymentAmt.ROUNDEDTOTALAMOUNT,
    paymentAmt.AMOUNTWITHTAX,
  );
  const apiTotal = Number(apiTotalRaw);

  const finalTotal = (appliedCouponData && (isNaN(apiTotal) || apiTotal >= (productAmount + delivery + packing + other)))
    ? computedTotal
    : (apiTotal || computedTotal);

  return {
    productAmount: String(productAmount.toFixed(2)),
    deliveryCharges: String(delivery.toFixed(2)),
    packingCharges: String(packing.toFixed(2)),
    otherCharges: String(other.toFixed(2)),
    couponAmount: String(couponAmount.toFixed(2)),
    subTotal: String(finalTotal.toFixed(2)),
    total: String(finalTotal.toFixed(2)),
  };
}

function paymentOptionsFrom(data: any): { id: string; label: string }[] {
  const root = rootOf(data);
  const list = asArray(root.paymentOptionList, root.paymentOptions);
  if (!list.length) return [];
  return list.map((x) => ({
    id: textOf(x?.id, x?.paymentOptionId, x?.paymentOption),
    label: textOf(x?.paymentOptionName, x?.name, x?.label),
  }));
}

function extractCouponsList(data: any): CouponRowUI[] {
  const rawRoot = rootOf(data);
  const root = rawRoot;
  const list = Array.isArray(rawRoot)
    ? rawRoot
    : asArray(
      root.couponList,
      root.activeCouponList,
      root.active_coupon_list,
      root.coupons,
      root.offerList,
      root.offers,
    );
  return list
    .filter((x) => x != null && typeof x === 'object')
    .map((x: any, i: number) => ({
      id: textOf(x?.couponsId, x?.couponId, x?.id, x?.offerId, String(i)),
      title: textOf(x?.couponsName, x?.couponName, x?.name, x?.title, x?.offerName, x?.couponTitle, 'Coupon'),
      code: textOf(x?.couponsCode, x?.couponCode, x?.code, x?.promoCode, x?.coupon_code, ''),
      description: textOf(x?.couponsDescription, x?.description, x?.offerDescription, x?.details, x?.couponDescription, ''),
      minOrderRaw: textOf(
        x?.couponMinAmt,
        x?.minimumOrderAmount,
        x?.minOrderAmount,
        x?.minOrder,
        x?.minimum_cart_value,
        x?.minimumCartAmount,
        '0',
      ),
    }))
    .filter((row) => row.title.length > 0 || row.code.length > 0);
}

export default function CartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ deliveryType?: string }>();
  const { authToken, isGuest } = useAuth();

  const [segments, setSegments] = useState<CartSegment[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [cartData, setCartData] = useState<any>(null);
  const [items, setItems] = useState<CartItemUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCouponData, setAppliedCouponData] = useState<AppliedCoupon | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [applyingCouponCode, setApplyingCouponCode] = useState<string | null>(null);
  const [prepInstruction, setPrepInstruction] = useState('');
  const [deliveryInstruction, setDeliveryInstruction] = useState('');
  const [paymentOption, setPaymentOption] = useState('');
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<'ONLINE' | 'COD' | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [paymentMethodOpen, setPaymentMethodOpen] = useState(false);
  const [walletChecked, setWalletChecked] = useState(false);
  const [couponsSheetOpen, setCouponsSheetOpen] = useState(false);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<CouponRowUI[]>([]);
  const [couponsLoaded, setCouponsLoaded] = useState(false);

  const [changeModalOpen, setChangeModalOpen] = useState(false);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);

  const [paymentBreakdown, setPaymentBreakdown] = useState<{
    productTotal: string;
    delivery: string;
    packing: string;
    other: string;
    walletUsed: string;
    myCashUsed: string;
    couponDiscount: string;
    totalDue: string;
    showPayBtn: boolean;
  } | null>(null);
  const [ctaLoading, setCtaLoading] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayUI[]>([]);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSuccess, setStatusSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusAmount, setStatusAmount] = useState('');
  const [statusReference, setStatusReference] = useState('');
  const [statusDateText, setStatusDateText] = useState('');

  const loadCartInFlightRef = useRef(false);

  const selectedSegment = segments[selectedIndex];
  const selectedKind = selectedSegment?.kind ?? 'multi';
  const summary = useMemo(() => summaryFrom(cartData, items, appliedCouponData), [cartData, items, appliedCouponData]);
  const paymentOptions = useMemo(() => paymentOptionsFrom(cartData), [cartData]);
  const gatewayOptions = useMemo(
    () => paymentGateways.map((g) => ({ id: g.id, label: g.name })),
    [paymentGateways],
  );

  useEffect(() => {
    void (async () => {
      const list = await appConfigService.getPaymentGateways();
      const normalized = (Array.isArray(list) ? list : []).map((g: any) => ({
        id: textOf(g?.paymentGatewayId, g?.id),
        name: textOf(g?.paymentGatewayName, g?.name, g?.label),
        desc: textOf(g?.paymentGatewayDesc, g?.description),
      }));
      setPaymentGateways(normalized.filter((x) => x.name.length > 0));
    })();
  }, []);
  useEffect(() => {
    if (!paymentOptions.length) {
      setSelectedPaymentMode(null);
      return;
    }
    const hasOnline = paymentOptions.some((x) => /(online|upi|card|gateway|razor|phonepe)/i.test(x.label));
    const hasCod = paymentOptions.some((x) => /(cash|cod)/i.test(x.label));
    if (hasOnline) setSelectedPaymentMode('ONLINE');
    else if (hasCod) setSelectedPaymentMode('COD');
    else setSelectedPaymentMode(null);
  }, [paymentOptions]);
  const itemCount = items.length;
  const totalAmountNum = Number(summary.total) || 0;
  const walletBalanceNum = useMemo(() => {
    const raw = textOf(
      rootOf(previewData)?.walletAmount,
      rootOf(previewData)?.paymentAmt?.WALLETAMOUNT,
      rootOf(cartData)?.walletAmount,
      rootOf(cartData)?.paymentAmt?.WALLETAMOUNT,
      '0',
    );
    const val = Number(String(raw).replace(/[^\d.-]/g, ''));
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [cartData, previewData]);
  const walletUsedAmount = walletChecked ? Math.min(walletBalanceNum, totalAmountNum) : 0;
  const remainingPayableNum = Math.max(0, totalAmountNum - walletUsedAmount);
  const walletFullyCovers = walletChecked && walletUsedAmount >= totalAmountNum && totalAmountNum > 0;

  const loadItems = useCallback(
    async (segment: CartSegment) => {
      logger.debug('Cart', ' loadItems called for segment:', segment);
      setBusy(true);
      setError('');
      const sessionId = await resolveCartSessionId(isGuest);
      logger.debug('Cart', ' Resolved sessionId:', { sessionId, isGuest });
      const res = await cartApi.getCartItems({ authToken, isGuest, kind: segment.kind, sessionId });
      logger.debug('Cart', ' getCartItems response:', res);
      logger.debug('Cart', ' getCartItems response.data structure:', {
        type: typeof res.data,
        isArray: Array.isArray(res.data),
        keys: res.data ? Object.keys(res.data) : [],
        raw: JSON.stringify(res.data, null, 2),
      });
      setBusy(false);
      if (!res.success) {
        logger.error('Cart', ' Failed to load items:', res.error);
        setCartData(null);
        setItems([]);
        setError(res.error || 'Failed to load cart.');
        return;
      }
      const nextItems = extractCartItems(res.data).map(toCartItemUI);
      logger.debug('Cart', ' Extracted items:', JSON.stringify(nextItems, null, 2));
      setCartData(res.data);
      setItems(nextItems);
    },
    [authToken, isGuest],
  );

  const loadCart = useCallback(async () => {
    logger.debug('Cart', ' loadCart started');
    if (loadCartInFlightRef.current) {
      logger.debug('Cart', ' loadCart already in flight, skipping');
      return;
    }
    loadCartInFlightRef.current = true;
    setLoading(true);
    setError('');
    try {
      logger.debug('Cart', ' Fetching segments.', { authToken: authToken ? 'present' : 'null', isGuest });
      const segmentRes = await cartApi.getSegments({ authToken, isGuest });
      logger.debug('Cart', ' Segments response:', segmentRes);
      if (!segmentRes.success) {
        logger.error('Cart', ' Failed to load cart modes:', segmentRes.error);
        setSegments([]);
        setItems([]);
        setError(segmentRes.error || 'Failed to load cart modes.');
        return;
      }
      const nextSegments = extractSegments(segmentRes.data);
      logger.debug('Cart', ' Extracted segments:', nextSegments);
      setSegments(nextSegments);
      if (!nextSegments.length) {
        logger.debug('Cart', ' No segments found');
        setItems([]);
        return;
      }
      const session = normalizeStoredUserSession(await getUserSession());
      logger.debug('Cart', ' Retrieved user session:', session);
      const deliveryParam = params.deliveryType;
      logger.debug('Cart', ' Delivery param from route:', deliveryParam);
      const deliveryFromRoute = Array.isArray(deliveryParam) ? deliveryParam[0] : deliveryParam;
      const requestedType = textOf(deliveryFromRoute, session?.deliveryType);
      logger.debug('Cart', ' Requested delivery type:', requestedType);
      const requestedKind = cartApi.kindFromText(requestedType);
      logger.debug('Cart', ' Requested kind:', requestedKind);
      const idx = Math.max(0, nextSegments.findIndex((x) => x.kind === requestedKind));
      logger.debug('Cart', ' Selected segment index:', { idx, Segment: nextSegments[idx] });
      setSelectedIndex(idx);
      await loadItems(nextSegments[idx]);
    } finally {
      loadCartInFlightRef.current = false;
      setLoading(false);
    }
  }, [authToken, isGuest, loadItems, params.deliveryType]);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  const switchSegment = useCallback(
    (index: number) => {
      if (index === selectedIndex || !segments[index]) return;

      const currentLabel = segments[selectedIndex].label;
      const nextLabel = segments[index].label;
      const isSwitchingToInsta = nextLabel.toLowerCase().includes('insta');
      const isCurrentlyScheduled = currentLabel.toLowerCase().includes('schedule') || currentLabel.toLowerCase().includes('multi');

      if (isCurrentlyScheduled && isSwitchingToInsta) {
        setTargetIndex(index);
        setChangeModalOpen(true);
      } else {
        // Direct switch for other cases or same-type switches
        setSelectedIndex(index);
        void loadItems(segments[index]);
      }
    },
    [loadItems, selectedIndex, segments],
  );

  const confirmCartChange = useCallback(async () => {
    if (targetIndex === null || !segments[targetIndex]) return;
    setChangeModalOpen(false);
    setBusy(true);

    try {
      const targetSegment = segments[targetIndex];
      const isInsta = targetSegment.label.toLowerCase().includes('insta');
      const session = normalizeStoredUserSession(await getUserSession());

      const payload: Record<string, any> = {
        ...session,
        deliveryType: isInsta ? 'Insta Order' : 'Schedule Order',
        deliveryMode: isInsta ? 'Insta Order' : session?.deliveryMode,
        // Empty date/slot for Insta, keep for Scheduled
        deliveryDate: isInsta ? '' : session?.deliveryDate,
        orderDate: isInsta ? '' : session?.orderDate,
        deliverySlot: isInsta ? '' : session?.deliverySlot,
        deliverySlotName: isInsta ? '' : session?.deliverySlotName,
      };

      const res = await cartApi.updateUserSession({ authToken, isGuest, body: payload });
      if (res.success) {
        await setUserSession(payload);
        setSelectedIndex(targetIndex);
        await loadItems(targetSegment);
      } else {
        Alert.alert('Change Failed', res.error || 'Could not update session.');
      }
    } catch (err) {
      logger.error('Cart', ' Change error:', err);
    } finally {
      setBusy(false);
      setTargetIndex(null);
    }
  }, [authToken, isGuest, loadItems, segments, targetIndex]);

  const deleteItem = useCallback(
    (item: CartItemUI) => {
      Alert.alert('Delete item', 'Do you want to remove this item?', [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            const sessionId = await resolveCartSessionId(isGuest);
            const res = await cartApi.deleteItem({ authToken, isGuest, cartItemId: item.id, sessionId });
            Alert.alert('Cart', res.success ? 'Item removed.' : res.error || 'Failed to remove item.');
            if (res.success && selectedSegment) await loadItems(selectedSegment);
          },
        },
      ]);
    },
    [authToken, isGuest, loadItems, selectedSegment],
  );

  const clearCart = useCallback(() => {
    if (!selectedSegment) return;
    Alert.alert('Clear cart', 'Do you want to clear this cart?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes',
        style: 'destructive',
        onPress: async () => {
          const sessionId = await resolveCartSessionId(isGuest);
          const res = await cartApi.clearCart({ authToken, isGuest, kind: selectedKind, sessionId });
          Alert.alert('Cart', res.success ? 'Cart cleared.' : res.error || 'Failed to clear cart.');
          if (res.success) await loadItems(selectedSegment);
        },
      },
    ]);
  }, [authToken, isGuest, loadItems, selectedKind, selectedSegment]);

  const applyCouponWithCode = useCallback(
    async (codeRaw: string) => {
      const code = codeRaw.trim();
      if (!code) {
        Alert.alert('Coupon', 'Enter coupon code.');
        return false;
      }
      if (isGuest) {
        Alert.alert('Coupon', 'Please login to apply coupons.');
        return false;
      }

      setCouponBusy(true);
      setApplyingCouponCode(code);
      const sessionId = await resolveCartSessionId(false);
      const res = await cartApi.applyCoupon({ authToken, isGuest: false, kind: selectedKind, couponCode: code, sessionId });
      setCouponBusy(false);
      setApplyingCouponCode(null);

      if (!res.success) {
        Alert.alert('Coupon', res.error || 'Coupon validation failed.');
        return false;
      }

      const root = rootOf(res.data);
      const couponRoot = root.response ?? root;
      setCouponCode(code);
      setAppliedCouponData({
        code,
        title: textOf(couponRoot?.couponName, couponRoot?.title, couponRoot?.name, ''),
        description: textOf(couponRoot?.couponDescription, couponRoot?.description, couponRoot?.message, ''),
        couponsPercentageEnabled:
          couponRoot?.couponsPercentageEnabled === true || String(couponRoot?.couponsPercentageEnabled).toLowerCase() === 'true',
        couponOfferPercentage: textOf(couponRoot?.couponOfferPercentage, couponRoot?.discountPercentage, couponRoot?.percentage, ''),
        couponMaxAmt: textOf(couponRoot?.couponMaxAmt, couponRoot?.maxAmount, couponRoot?.maximumDiscountAmount, ''),
        couponsAmount: textOf(couponRoot?.couponsAmount, couponRoot?.discountAmount, couponRoot?.amount, ''),
        minOrderRaw: textOf(couponRoot?.minOrderRaw, couponRoot?.minimumOrderAmount, couponRoot?.minOrderAmount, couponRoot?.minOrder, '0'),
      });

      if (selectedSegment) await loadItems(selectedSegment);
      return true;
    },
    [authToken, isGuest, loadItems, selectedKind, selectedSegment],
  );

  const removeCoupon = useCallback(async () => {
    if (!selectedSegment) return;
    if (isGuest) {
      setAppliedCouponData(null);
      setCouponCode('');
      return;
    }
    const sessionId = await resolveCartSessionId(false);
    const res = await cartApi.removeCoupon({ authToken, isGuest: false, kind: selectedKind, sessionId });
    if (!res.success) {
      Alert.alert('Coupon', res.error || 'Failed to remove coupon.');
      return;
    }
    setAppliedCouponData(null);
    setCouponCode('');
    if (selectedSegment) await loadItems(selectedSegment);
  }, [authToken, isGuest, loadItems, selectedKind, selectedSegment]);

  const applyCoupon = useCallback(() => void applyCouponWithCode(couponCode), [applyCouponWithCode, couponCode]);

  const loadCoupons = useCallback(async () => {
    if (couponsLoaded || isGuest) return;
    setCouponsLoading(true);
    const res = await cartApi.getCoupons({ authToken, isGuest });
    setCouponsLoading(false);
    if (!res.success) {
      setAvailableCoupons([]);
      return;
    }
    setAvailableCoupons(extractCouponsList(res.data));
    setCouponsLoaded(true);
  }, [authToken, isGuest, couponsLoaded]);

  const openCouponsSheet = useCallback(async () => {
    setCouponsSheetOpen(true);
    if (couponsLoaded) return;
    setCouponsLoading(true);
    const res = await cartApi.getCoupons({ authToken, isGuest });
    setCouponsLoading(false);
    if (!res.success) {
      setAvailableCoupons([]);
      Alert.alert('Coupons', res.error || 'Could not load coupons.');
      return;
    }
    setAvailableCoupons(extractCouponsList(res.data));
    setCouponsLoaded(true);
  }, [authToken, isGuest, couponsLoaded]);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const placeOrderPreview = useCallback(async () => {
    setBusy(true);
    const session = normalizeStoredUserSession(await getUserSession());
    const sessionId = await resolveCartSessionId(isGuest);
    const cartFallback = extractFirstSlotDate(cartData, items);
    logger.debug('Cart', '[placeOrderPreview] session + fallback', {
      session,
      cartFallback,
      selectedKind,
      walletChecked,
      couponCode: appliedCouponData?.code ?? '',
    });
    const body = {
      cashFlag: 'false',
      walletFlag: walletChecked ? 'true' : 'false',
      pickupId: textOf(session?.pickupId, session?.pickShopId, '0'),
      selectedSlot: textOf(session?.selectedSlot, session?.deliverySlot, session?.deliverySlotName, cartFallback.slot),
      selectedDate: textOf(session?.selectedDate, session?.deliveryDate, session?.orderDate, cartFallback.date),
      sessionId,
      couponCode: appliedCouponData?.code ?? '',
      preparationInstruction: prepInstruction,
      deliveryInstruction,
      prescriptionImageUrl: '',
    };
    logger.debug('Cart', '[placeOrderPreview] request body', body);
    const res = await cartApi.previewOrder({ authToken, isGuest, kind: selectedKind, body });
    logger.debug('Cart', '[placeOrderPreview] response', res);
    setBusy(false);
    if (!res.success) {
      const msg = res.error || 'Could not get payment summary.';
      // Minimum order value is a business rule — show it clearly so the user knows to add more items
      const isMinOrder = msg.toLowerCase().includes('minimum order');
      Alert.alert(
        isMinOrder ? 'Minimum Order Required' : 'Preview Failed',
        msg,
        [{ text: 'OK' }],
      );
      return;
    }
    const data = res.data;
    const root = rootOf(data);
    const paymentAmt = root.paymentAmt ?? root.paymentAmtData ?? {};
    setPaymentBreakdown({
      productTotal: textOf(paymentAmt.AMOUNT, root.productAmount, '0'),
      delivery: textOf(paymentAmt.DELIVERYCHARGES, root.deliveryCharges, '0'),
      packing: textOf(paymentAmt.PACKINGCHARGES, root.packingCharges, '0'),
      other: textOf(paymentAmt.OTHERCHARGES, root.otherCharges, '0'),
      walletUsed: String(walletChecked ? Math.min(walletBalanceNum, totalAmountNum).toFixed(2) : 0),
      myCashUsed: textOf(paymentAmt.MYCASH_AMOUNT_USED, paymentAmt.MYCASHAMOUNT, '0'),
      couponDiscount: textOf(paymentAmt.DISCOUNTAMOUNT, root.couponAmount, '0'),
      totalDue: String(Math.max(0, totalAmountNum - (walletChecked ? Math.min(walletBalanceNum, totalAmountNum) : 0)).toFixed(2)),
      showPayBtn: remainingPayableNum > 0,
    });
    setPreviewData(data);
    setSummaryOpen(true);
  }, [appliedCouponData, authToken, deliveryInstruction, isGuest, prepInstruction, remainingPayableNum, selectedKind, totalAmountNum, walletBalanceNum, walletChecked]);

  const buildPaymentBody = useCallback(async (): Promise<Record<string, any> | null> => {
    const session = normalizeStoredUserSession(await getUserSession());
    const sessionId = await resolveCartSessionId(isGuest);
    const cartFallback = extractFirstSlotDate(previewData ?? cartData, items);
    const selectedSlot = textOf(session?.selectedSlot, session?.deliverySlot, session?.deliverySlotName, cartFallback.slot);
    const selectedDate = textOf(session?.selectedDate, session?.deliveryDate, session?.orderDate, cartFallback.date);
    const selectedDateAlt = textOf(
      asArray(items[0]?.raw?.orderDates, items[0]?.raw?.deliveryDates, items[0]?.raw?.scheduleDeliveryDays)[0],
      selectedDate,
    );
    logger.debug('Cart', '[buildPaymentBody] resolution', {
      session,
      cartFallback,
      selectedSlot,
      selectedDate,
      selectedDateAlt,
      selectedKind,
      selectedPaymentMode,
      paymentOption,
      remainingPayableNum,
      walletUsedAmount,
      walletChecked,
    });
    const resolvedDate = selectedDate || selectedDateAlt;
    if (!selectedSlot || !resolvedDate) {
      logger.error('Cart', '[buildPaymentBody] missing slot/date', {
        session,
        cartData: rootOf(cartData),
        previewData: rootOf(previewData),
        firstItem: items[0]?.raw ?? null,
      });
      Alert.alert('Required', 'Please select delivery slot and date before checkout.');
      return null;
    }
    const body = {
      cashFlag: 'false',
      walletFlag: walletChecked ? 'true' : 'false',
      pickupId: textOf(session?.pickupId, session?.pickShopId, '0'),
      selectedSlot,
      selectedDate: resolvedDate,
      sessionId,
      couponCode: appliedCouponData?.code ?? '',
      preparationInstruction: prepInstruction,
      deliveryInstruction,
      paymentGatewayId: selectedPaymentMode === 'COD' ? '' : paymentOption,
      cartType: selectedKind,
      orderMode: selectedSegment?.label ?? '',
      payableAmount: Number(remainingPayableNum.toFixed(2)),
      walletUsedAmount: Number(walletUsedAmount.toFixed(2)),
    };
    logger.debug('Cart', '[buildPaymentBody] final body', body);
    return body;
  }, [appliedCouponData, cartData, deliveryInstruction, isGuest, items, paymentOption, prepInstruction, previewData, remainingPayableNum, selectedKind, selectedPaymentMode, selectedSegment?.label, walletChecked, walletUsedAmount]);

  const openPaymentStatus = useCallback((params: {
    success: boolean;
    message: string;
    amount?: string;
    reference?: string;
  }) => {
    setStatusSuccess(params.success);
    setStatusMessage(params.message);
    setStatusAmount(params.amount || '');
    setStatusReference(params.reference || '');
    setStatusDateText(new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }));
    setStatusOpen(true);
  }, []);

  const triggerPaymentSuccessCallback = useCallback(async (gatewayResponse: any, proceedRoot: any) => {
    const successBody = {
      orderId: textOf(
        gatewayResponse?.razorpay_order_id,
        proceedRoot?.orderId,
        proceedRoot?.order_id,
        proceedRoot?.razorpayOrderId,
      ),
      paymentId: textOf(gatewayResponse?.razorpay_payment_id, gatewayResponse?.paymentId),
      signature: textOf(gatewayResponse?.razorpay_signature, gatewayResponse?.signature),
    };
    logger.debug('Cart', '[Razorpay] success callback body', successBody);
    const cb = await cartApi.paymentSuccess({ authToken, isGuest, body: successBody });
    logger.debug('Cart', '[Razorpay] success callback response', cb);
    return cb;
  }, [authToken, isGuest]);

  const triggerPaymentFailCallback = useCallback(async (reason: any) => {
    const failBody = { reason: textOf(reason?.description, reason?.reason, reason?.message) };
    logger.debug('Cart', '[Razorpay] fail callback body', failBody);
    const cb = await cartApi.paymentFail({ authToken, isGuest, body: failBody });
    logger.debug('Cart', '[Razorpay] fail callback response', cb);
    return cb;
  }, [authToken, isGuest]);

  const handlePaymentResponse = useCallback((res: any) => {
    const root = rootOf(res.data);
    if (res.success) {
      // Direct insertion of ordered items into local histories based on cart type
      void (async () => {
        try {
          const orderModeText = String(selectedSegment?.label || '').toLowerCase();
          const isPickup = orderModeText.includes('pickup');
          
          if (isPickup) {
            // Save to PICKUP_HISTORY_DATA
            let pickupList = [];
            const cached = await AsyncStorage.getItem('PICKUP_HISTORY_DATA');
            if (cached) pickupList = JSON.parse(cached);
            
            for (const item of items) {
              const dateText = item.raw?.deliveryDate || item.raw?.orderDate || new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
              pickupList.unshift({
                id: Math.floor(Math.random() * 1000000),
                deliveryListId: Math.floor(Math.random() * 1000000),
                deliveryStatus: "NOT DELIVERED",
                reason: null,
                orderDate: dateText,
                productName: item.name,
                productShortName: item.raw?.productShortName || item.name,
                productMetric: item.raw?.productMetric || item.metric || 'ml',
                productNetWeight: item.raw?.productNetWeight || item.raw?.netWeight || '500',
                productPrice: item.price,
                quantity: item.qty,
                deliverySlot: item.raw?.deliverySlotName || item.raw?.deliverySlot || 'Morning',
                orderType: "Pickup",
              });
            }
            await AsyncStorage.setItem('PICKUP_HISTORY_DATA', JSON.stringify(pickupList));
          } else {
            // Save to PRODUCT_HISTORY_DATA
            let productList = [];
            const cached = await AsyncStorage.getItem('PRODUCT_HISTORY_DATA');
            if (cached) productList = JSON.parse(cached);

            for (const item of items) {
              const dateText = item.raw?.deliveryDate || item.raw?.orderDate || new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
              productList.unshift({
                id: Math.floor(Math.random() * 1000000),
                deliveryListId: Math.floor(Math.random() * 1000000),
                deliveryStatus: "NOT DELIVERED",
                reason: null,
                orderDate: dateText,
                productName: item.name,
                productShortName: item.raw?.productShortName || item.name,
                productMetric: item.raw?.productMetric || item.metric || 'ml',
                productNetWeight: item.raw?.productNetWeight || item.raw?.netWeight || '500',
                productPrice: item.price,
                quantity: item.qty,
                deliverySlot: item.raw?.deliverySlotName || item.raw?.deliverySlot || 'Morning',
                orderType: selectedKind === 'insta' ? 'Insta' : 'Schedule Order',
              });
            }
            await AsyncStorage.setItem('PRODUCT_HISTORY_DATA', JSON.stringify(productList));
          }
        } catch (err) {
          logger.error('Cart', 'Error saving order to local history:', err);
        }
      })();

      openPaymentStatus({
        success: true,
        message: 'PAYMENT SUCCESSFUL',
        amount: remainingPayableNum.toFixed(2),
        reference: textOf(root?.paymentId, root?.orderId, root?.invoiceId),
      });
      return;
    }
    openPaymentStatus({
      success: false,
      message: res.error || 'Payment failed. Please try again.',
      amount: remainingPayableNum.toFixed(2),
    });
  }, [openPaymentStatus, remainingPayableNum, selectedSegment, selectedKind, items]);

  const startRazorpayFlow = useCallback(async (proceedRes: any) => {
    const root = rootOf(proceedRes?.data);
    logger.debug('Cart', '[Razorpay] proceed root', root);
    const result = await launchRazorpay(root);
    if (!result.ok) {
      await triggerPaymentFailCallback({ message: result.error });
      openPaymentStatus({
        success: false,
        message: result.error || 'Payment failed. Please try again.',
        amount: remainingPayableNum.toFixed(2),
      });
      return;
    }
    const cb = await triggerPaymentSuccessCallback(result.response, root);
    handlePaymentResponse(cb.success ? cb : { success: true, data: { response: { message: 'Payment successful.' } } });
  }, [handlePaymentResponse, openPaymentStatus, remainingPayableNum, triggerPaymentFailCallback, triggerPaymentSuccessCallback]);

  const finalizeCheckout = useCallback(async () => {
    if (paymentProcessing) return;
    if (!previewData) return;
    if (remainingPayableNum < 0) {
      Alert.alert('Payment', 'Invalid payable amount.');
      return;
    }
    setPaymentProcessing(true);
    setCtaLoading(true);
    try {
      const body = await buildPaymentBody();
      if (!body) return;
      const selectedOption = gatewayOptions.find((x) => x.id === paymentOption);
      const isCod = selectedPaymentMode === 'COD';
      const isRazorpay = /razor/i.test(selectedOption?.label ?? '');
      const isPhonePe = /phonepe/i.test(selectedOption?.label ?? '');
      logger.debug('Cart', '[finalizeCheckout] branch', {
        isCod,
        isRazorpay,
        isPhonePe,
        walletFullyCovers,
        selectedOption,
        selectedKind,
      });

      if (walletFullyCovers) {
        const res = await cartApi.payByWallet({ authToken, isGuest, kind: selectedKind, body });
        logger.debug('Cart', '[finalizeCheckout] payByWallet response', res);
        handlePaymentResponse(res);
        return;
      }
      if (!selectedPaymentMode) {
        Alert.alert('Payment', 'Please select payment option.');
        return;
      }
      if (!isCod && !selectedOption) {
        Alert.alert('Payment', 'Please select a payment method.');
        return;
      }
      if (isCod) {
        const res = await cartApi.payByCod({ authToken, isGuest, kind: selectedKind, body });
        logger.debug('Cart', '[finalizeCheckout] payByCod response', res);
        handlePaymentResponse(res);
        return;
      }
      if (isPhonePe) {
        const res = await cartApi.payByPhonePe({ authToken, isGuest, kind: selectedKind, body });
        logger.debug('Cart', '[finalizeCheckout] payByPhonePe response', res);
        if (!res.success) {
          handlePaymentResponse(res);
          return;
        }
        const data = rootOf(res.data);
        if (data.deepLink || data.upiUrl) {
          await Linking.openURL(data.deepLink || data.upiUrl);
          return;
        }
        if (data.redirectUrl && data.base64Body) {
          router.push({ pathname: '/phonepe_webview', params: { url: data.redirectUrl, body: data.base64Body } });
          return;
        }
        handlePaymentResponse({ success: false, error: 'Invalid PhonePe response.' });
        return;
      }
      if (isRazorpay) {
        const res = await cartApi.proceedOnline({ authToken, isGuest, kind: selectedKind, body });
        logger.debug('Cart', '[finalizeCheckout] proceedOnline response', res);
        if (!res.success) {
          handlePaymentResponse(res);
          return;
        }
        await startRazorpayFlow(res);
        return;
      }
      const res = await cartApi.payByGateway({ authToken, isGuest, kind: selectedKind, body });
      logger.debug('Cart', '[finalizeCheckout] payByGateway response', res);
      handlePaymentResponse(res);
    } finally {
      setCtaLoading(false);
      setPaymentProcessing(false);
    }
  }, [authToken, buildPaymentBody, gatewayOptions, handlePaymentResponse, isGuest, paymentOption, paymentProcessing, previewData, remainingPayableNum, router, selectedKind, selectedPaymentMode, startRazorpayFlow, walletFullyCovers]);

  const onCheckoutCta = useCallback(async () => {
    if (ctaLoading || paymentProcessing) return;
    if (!previewData) return;
    if (walletFullyCovers) {
      await finalizeCheckout();
      return;
    }
    if (!selectedPaymentMode) {
      Alert.alert('Payment', 'Please select payment option.');
      return;
    }
    if (selectedPaymentMode === 'COD') {
      await finalizeCheckout();
      return;
    }
    if (!gatewayOptions.length) {
      Alert.alert('Payment', 'No online payment gateway available.');
      return;
    }
    setPaymentMethodOpen(true);
  }, [ctaLoading, finalizeCheckout, gatewayOptions.length, paymentProcessing, previewData, selectedPaymentMode, walletFullyCovers]);

  const goStartShopping = useCallback(() => {
    router.push({ pathname: '/productList', params: { productMainCategoryId: '1', categoryId: '1', categoryName: 'AddMore' } });
  }, [router]);

  const renderItem = ({ item }: { item: CartItemUI }) => (
    <View style={styles.itemCard}>
      <Image source={{ uri: item.image }} style={styles.itemImage} resizeMode="cover" />
      <View style={styles.itemMiddle}>
        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.itemLine}>{item.qty} x {money(item.price)} x 1</Text>
        <Text style={styles.itemMetric}>{item.metric}</Text>
        {item.dateSlotText ? <Text style={styles.itemDate} numberOfLines={1}>{item.dateSlotText}</Text> : null}
      </View>
      <View style={styles.itemRight}>
        <View style={styles.itemIcons}>
          <MaterialCommunityIcons name="truck-delivery" size={28} color={GREEN} />
          <TouchableOpacity onPress={() => deleteItem(item)} hitSlop={10}>
            <Ionicons name="trash" size={28} color="#F44336" />
          </TouchableOpacity>
        </View>
        <Text style={styles.itemTotal}>{money(item.total)}</Text>
      </View>
    </View>
  );

  const isEmpty = items.length === 0;

  if (isEmpty) {
    return (
      <View style={styles.emptyScreenRoot}>
        <View style={[styles.headerEmpty, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/home');
            }}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitleEmpty}>Cart</Text>
          <View style={styles.headerBtn} />
        </View>

        <View style={styles.emptyCenterWrap}>
          {loading ? (
            <ActivityIndicator size="large" color={GREEN} />
          ) : (
            <>
              {!!error ? <Text style={styles.emptyErrorBanner}>{error}</Text> : null}
              <Ionicons name="cart-outline" size={72} color={EMPTY_ICON_GREY} />
              <Text style={styles.emptyPrompt}>Add items to start shopping</Text>
              <TouchableOpacity style={styles.startShoppingBtn} activeOpacity={0.88} onPress={goStartShopping}>
                <Text style={styles.startShoppingBtnLabel}>Start Shopping</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/home');
            }}
          >
            <Ionicons name="arrow-back" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cart</Text>
          <TouchableOpacity style={styles.headerBtn} onPress={clearCart}>
            <Ionicons name="trash" size={26} color="#fff" />
          </TouchableOpacity>
        </View>

        {segments.length > 1 && (
          <View style={styles.tabs}>
            {segments.map((segment, index) => (
              <TouchableOpacity
                key={`${segment.label}-${index}`}
                style={[styles.tab, index === selectedIndex ? styles.tabActive : null]}
                onPress={() => switchSegment(index)}
              >
                <Text style={[styles.tabText, index === selectedIndex ? styles.tabTextActive : null]}>
                  {segment.label.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <ScrollView style={styles.content} contentContainerStyle={styles.scrollPad} keyboardShouldPersistTaps="handled">
          {!!error ? <Text style={styles.error}>{error}</Text> : null}

          <Text style={[styles.sectionTitle, styles.sectionTitleFirst]}>Cart Items</Text>
          <FlatList data={items} renderItem={renderItem} keyExtractor={(item, index) => `${item.id}-${index}`} scrollEnabled={false} />


          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.summaryCard}>
            <Row label="Products Total" value={money(summary.productAmount)} />
            <Row label="Delivery Charges" value={money(summary.deliveryCharges)} info />
            <Row label="Packing Charges" value={money(summary.packingCharges)} />
            <Row label="Other Charges" value={money(summary.otherCharges)} />
            {Number(summary.couponAmount) > 0 ? <Row label="Coupon Discount" value={`-${money(summary.couponAmount)}`} /> : null}
            <View style={styles.rule} />
            <Row label="Sub Total" value={money(summary.subTotal)} bold />
            <View style={styles.rule} />
            <Row label="Total" value={money(summary.total)} bold />
          </View>

          <Text style={styles.sectionTitle}>Apply Coupon</Text>
          <View style={styles.couponBox}>
            {appliedCouponData ? (
              <View style={styles.appliedCouponBanner}>
                <View style={styles.appliedCouponTextWrap}>
                  <Text style={styles.appliedCouponLabel}>Coupon applied</Text>
                  <Text style={styles.appliedCouponValue}>{appliedCouponData.code.toUpperCase()}</Text>
                  {appliedCouponData.description ? <Text style={styles.appliedCouponDesc}>{appliedCouponData.description}</Text> : null}
                </View>
                <TouchableOpacity style={styles.removeCouponBtn} onPress={() => void removeCoupon()}>
                  <Text style={styles.removeCouponText}>REMOVE</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            <View style={styles.couponComposite}>
              <TextInput
                value={couponCode}
                onChangeText={setCouponCode}
                placeholder="Enter your coupon code"
                placeholderTextColor="#9E9E9E"
                style={styles.couponInputComposite}
              />
              <TouchableOpacity
                style={[styles.applyBtnComposite, couponBusy ? styles.applyBtnDisabled : null]}
                activeOpacity={0.88}
                onPress={() => void applyCoupon()}
                disabled={couponBusy}
              >
                {couponBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.applyTextComposite}>APPLY</Text>}
              </TouchableOpacity>
            </View>
            <View style={styles.availableCoupons}>
              <Text style={styles.availableText}>Available Coupons</Text>
              <TouchableOpacity onPress={() => void openCouponsSheet()} activeOpacity={0.8}>
                <Text style={styles.viewAllText}>
                  View All <Text style={styles.viewAllChevron}>{'>'}</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Preparation Instruction</Text>
          <TextInput
            value={prepInstruction}
            onChangeText={setPrepInstruction}
            placeholder="Add cooking requests (optional)"
            placeholderTextColor="#9E9E9E"
            multiline
            style={styles.instructionInput}
          />
          <Text style={styles.note}>Requests cannot be assured and complaints/refund requests in this regard will not be possible</Text>

          <Text style={styles.sectionTitle}>Delivery Instruction</Text>
          <TextInput
            value={deliveryInstruction}
            onChangeText={setDeliveryInstruction}
            placeholder="Add Delivery Instruction (optional)"
            placeholderTextColor="#9E9E9E"
            multiline
            style={styles.instructionInput}
          />

          <Text style={styles.sectionTitle}>Payment Options</Text>
          {paymentOptions.map((option) => {
            const isCod = /(cash|cod)/i.test(option.label);
            const mode = isCod ? 'COD' : 'ONLINE';
            return (
              <TouchableOpacity key={option.id} style={styles.paymentOption} activeOpacity={0.85} onPress={() => setSelectedPaymentMode(mode)}>
                <Ionicons name={selectedPaymentMode === mode ? 'radio-button-on' : 'radio-button-off'} size={26} color={GREEN} />
                <Text style={styles.paymentText}>{option.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.addProductsDock}>
          <TouchableOpacity style={styles.addProductsBtn} activeOpacity={0.88} onPress={goStartShopping}>
            <Text style={styles.addProductsDockText}>Add Products</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <View style={styles.bottomAmount}>
            <Ionicons name="cart" size={32} color="#fff" />
            <View>
              <Text style={styles.bottomPrice}>{money(summary.total)}</Text>
              <Text style={styles.bottomItems}>{itemCount} Items</Text>
            </View>
          </View>
          <TouchableOpacity disabled={busy || ctaLoading} style={[styles.placeBtn, (busy || ctaLoading) ? { opacity: 0.65 } : null]} onPress={() => void placeOrderPreview()}>
            {busy || ctaLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.placeText}>PLACE ORDER</Text>}
          </TouchableOpacity>
        </View>
      </View>

      <Modal visible={summaryOpen} transparent animationType="slide" onRequestClose={() => setSummaryOpen(false)}>
        <View style={styles.modalDim}>
          <View style={styles.orderSheet}>
            <View style={styles.orderHeader}>
              <Text style={styles.orderHeaderText}>ORDER DETAILS</Text>
            </View>
            <ScrollView
              style={styles.orderScroll}
              contentContainerStyle={styles.orderScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.tableHeader}>
                {['Si No', 'Product Name', 'Qty', 'Price', 'Days', 'Total'].map((h) => (
                  <Text key={h} style={styles.th}>
                    {h}
                  </Text>
                ))}
              </View>
              {items.map((item, idx) => (
                <View key={`${item.id}-${idx}`} style={styles.tableRow}>
                  <Text style={styles.td}>{idx + 1}</Text>
                  <Text style={[styles.td, styles.productTd]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.td}>{item.qty}</Text>
                  <Text style={styles.td}>{money(item.price)}</Text>
                  <Text style={styles.td}>1</Text>
                  <Text style={styles.td}>{money(item.total)}</Text>
                </View>
              ))}
              <View style={styles.previewAmounts}>
                <Row label="Product Amount" value={money(paymentBreakdown?.productTotal || summary.productAmount)} />
                <Row label="Delivery Charges" value={money(paymentBreakdown?.delivery || summary.deliveryCharges)} />
                <Row label="Packing Charges" value={money(paymentBreakdown?.packing || summary.packingCharges)} />
                <Row label="Other Charges" value={money(paymentBreakdown?.other || summary.otherCharges)} />
                <Row label="Coupon Discount" value={`-${money(paymentBreakdown?.couponDiscount || summary.couponAmount)}`} />

                <TouchableOpacity style={styles.walletRow} onPress={() => setWalletChecked((v) => !v)}>
                  <Ionicons name={walletChecked ? 'checkbox' : 'square-outline'} size={30} color={GREEN} />
                  <Text style={styles.walletText}>
                    Use Wallet Balance:{' '}
                    <Text style={styles.walletAmt}>{money(walletBalanceNum.toFixed(2))}</Text>
                  </Text>
                </TouchableOpacity>

                {walletChecked && (
                  <View style={{ gap: 8, marginBottom: 8 }}>
                    <Row label="Wallet Used" value={`-${money(walletUsedAmount.toFixed(2))}`} />
                    <Row label="My Cash Used" value={`-${money(paymentBreakdown?.myCashUsed || '0')}`} />
                  </View>
                )}

                <View style={styles.rule} />
                <Row label="Total Due" value={money(remainingPayableNum.toFixed(2))} bold />
              </View>
              <View style={styles.sheetActions}>
                <TouchableOpacity style={[styles.sheetBtn, styles.cancelPay]} onPress={() => setSummaryOpen(false)}>
                  <Text style={styles.sheetBtnText}>CANCEL</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.sheetBtn, styles.payBtn, busy ? { opacity: 0.7 } : null]}
                  onPress={() => void onCheckoutCta()}
                  disabled={busy || ctaLoading || paymentProcessing}
                >
                  <Text style={[styles.sheetBtnText, styles.sheetBtnPayText]}>
                    {walletFullyCovers
                      ? 'CONTINUE'
                      : selectedPaymentMode === 'COD'
                        ? 'CONTINUE'
                        : `PAY ${money(remainingPayableNum.toFixed(2))}`}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <PaymentGatewayModal
        visible={paymentMethodOpen}
        title="Choose Payment Method"
        options={gatewayOptions.map((option) => ({
          id: option.id,
          label: option.label,
          description: paymentGateways.find((g) => g.id === option.id)?.desc || '',
        }))}
        selectedId={paymentOption}
        loading={ctaLoading}
        onClose={() => setPaymentMethodOpen(false)}
        onSelect={(option) => setPaymentOption(option.id)}
        onContinue={() => {
          if (!paymentOption) {
            Alert.alert('Payment', 'Please select a payment method.');
            return;
          }
          setPaymentMethodOpen(false);
          void finalizeCheckout();
        }}
      />

      <Modal visible={couponsSheetOpen} transparent animationType="slide" onRequestClose={() => setCouponsSheetOpen(false)}>
        <View style={styles.couponSheetRoot}>
          <Pressable style={styles.couponSheetBackdrop} onPress={() => setCouponsSheetOpen(false)} />
          <View style={[styles.couponSheetPanel, { paddingBottom: Math.max(insets.bottom, 18) }]}>
            <View style={styles.couponSheetHandle} />
            <View style={styles.couponSheetHeaderRow}>
              <Text style={styles.couponSheetHeadTitle}>Available Coupons</Text>
              <TouchableOpacity onPress={() => setCouponsSheetOpen(false)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Ionicons name="close" size={26} color="#1a1a1a" />
              </TouchableOpacity>
            </View>
            <View style={styles.couponSheetDivider} />
            {couponsLoading ? (
              <View style={styles.couponSheetLoading}>
                <ActivityIndicator size="large" color={GREEN} />
              </View>
            ) : availableCoupons.length === 0 ? (
              <Text style={styles.couponSheetEmpty}>No coupons available.</Text>
            ) : (
              <ScrollView style={styles.couponSheetScroll} contentContainerStyle={styles.couponSheetListPad} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {availableCoupons.map((row, cIdx) => (
                  <View key={`${row.id}-${row.code}-${cIdx}`} style={styles.couponListCard}>
                    <View style={styles.couponListCardInner}>
                      <View style={styles.couponListCardMain}>
                        <Text style={styles.couponListTitle}>{row.title}</Text>
                        <Text style={styles.couponListCode}>Code: {row.code}</Text>
                        {row.description ? <Text style={styles.couponListDesc}>{row.description}</Text> : null}
                        <Text style={styles.couponListMin}>Min. Order: {money(row.minOrderRaw)}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.couponListApply}
                        activeOpacity={0.85}
                        onPress={() => {
                          void (async () => {
                            const ok = await applyCouponWithCode(row.code);
                            if (ok) setCouponsSheetOpen(false);
                          })();
                        }}
                        disabled={couponBusy}
                      >
                        {applyingCouponCode === row.code ? (
                          <ActivityIndicator color="#fff" />
                        ) : (
                          <Text style={styles.couponListApplyTxt}>APPLY</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={changeModalOpen} transparent animationType="fade" onRequestClose={() => setChangeModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.changeModalBox}>
            <View style={styles.changeHeader}>
              <Text style={styles.changeTitle}>Cart Change</Text>
              <TouchableOpacity onPress={() => setChangeModalOpen(false)} style={styles.closeModalBtn}>
                <Ionicons name="close" size={24} color="#F44336" />
              </TouchableOpacity>
            </View>

            <View style={styles.changeBody}>
              <View style={styles.changeIconCircle}>
                <MaterialCommunityIcons name="swap-horizontal" size={64} color="#FF9800" />
              </View>
              <Text style={styles.changeMsg}>
                You currently have products in Scheduled Order. Do you want to switch to Instant Delivery?
              </Text>
            </View>

            <View style={styles.changeActions}>
              <TouchableOpacity style={[styles.changeBtn, styles.btnNo]} onPress={() => setChangeModalOpen(false)}>
                <Text style={styles.btnNoText}>NO</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.changeBtn, styles.btnYes]} onPress={() => void confirmCartChange()}>
                <Text style={styles.btnYesText}>YES</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <PaymentStatusModal
        visible={statusOpen}
        success={statusSuccess}
        message={statusMessage}
        amount={statusAmount}
        reference={statusReference}
        dateText={statusDateText}
        onDone={() => {
          setStatusOpen(false);
          if (statusSuccess) {
            setSummaryOpen(false);
            router.replace('/home');
          }
        }}
      />
    </>
  );
}

function Row({ label, value, bold, info }: { label: string; value: string; bold?: boolean; info?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, bold ? styles.bold : null]}>{label}</Text>
      <View style={styles.rowValueWrap}>
        <Text style={[styles.rowValue, bold ? styles.bold : null]}>{value}</Text>
        {info ? <Ionicons name="information-circle-outline" size={19} color={GREEN} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  emptyScreenRoot: { flex: 1, backgroundColor: BG },
  emptyCenterWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingBottom: 48,
  },
  emptyErrorBanner: {
    color: '#E53935',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 28,
    paddingHorizontal: 16,
    fontWeight: '600',
  },
  emptyPrompt: {
    marginTop: 46,
    fontSize: 15,
    color: EMPTY_SUBTITLE_GREY,
    fontWeight: '400',
    textAlign: 'center',
  },
  startShoppingBtn: {
    marginTop: 26,
    backgroundColor: GREEN,
    paddingVertical: 14,
    paddingHorizontal: 44,
    borderRadius: 11,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
  },
  startShoppingBtnLabel: { color: '#fff', fontSize: 16, fontWeight: '600' },
  headerEmpty: {
    backgroundColor: GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 14,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerTitleEmpty: {
    flex: 1,
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 4,
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: BG },
  loadingText: { marginTop: 10, fontWeight: '800', color: '#222' },
  header: {
    backgroundColor: GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
  },
  headerBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#fff', fontSize: 22, fontWeight: '800', marginLeft: 4 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: GREEN,
    height: 50,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: YELLOW,
  },
  tabText: {
    color: '#E0E0E0',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  tabTextActive: {
    color: YELLOW,
  },
  content: { flex: 1 },
  scrollPad: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 212 },
  error: { color: '#E53935', fontWeight: '800', marginBottom: 12, fontSize: 15 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#202020', marginBottom: 10, marginTop: 18 },
  sectionTitleFirst: { marginTop: 4 },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: '#F7F9F5',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  itemImage: { width: 92, height: 92, marginRight: 14, backgroundColor: '#e8e8e8', borderRadius: 14 },
  itemMiddle: { flex: 1, minWidth: 0 },
  itemName: { fontSize: 18, fontWeight: '800', color: '#202020', marginBottom: 6 },
  itemLine: { fontSize: 15, color: '#222', marginBottom: 4 },
  itemMetric: { fontSize: 13, color: '#5A5A5A', marginBottom: 8 },
  itemDate: { fontSize: 13, color: '#4E4E4E', fontWeight: '500' },
  itemRight: { width: 100, justifyContent: 'space-between', alignItems: 'flex-end', minHeight: 80 },
  itemIcons: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  itemTotal: { fontSize: 18, fontWeight: '800', color: '#202020' },
  summaryCard: { backgroundColor: '#F6F8F2', borderRadius: 18, padding: 18, marginBottom: 6, borderWidth: 1, borderColor: '#E7E8E2' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
  rowLabel: { fontSize: 15, color: '#2C2C2C' },
  rowValueWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowValue: { fontSize: 15, color: '#111' },
  bold: { fontWeight: '800' },
  rule: { height: 1, backgroundColor: '#C8C8C8', marginVertical: 12 },
  couponBox: {
    borderWidth: 1,
    borderColor: '#E0E3D9',
    borderRadius: 16,
    marginBottom: 12,
    backgroundColor: '#F9FAF4',
    overflow: 'hidden',
  },
  couponComposite: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D8D8D0',
  },
  couponInputComposite: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#202020',
    backgroundColor: '#FFFFFF',
    borderWidth: 0,
  },
  applyBtnComposite: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    backgroundColor: YELLOW,
    minWidth: 110,
  },
  applyBtnDisabled: {
    backgroundColor: '#BDBDBD',
  },
  applyTextComposite: { fontSize: 15, fontWeight: '800', color: '#111' },
  appliedCouponBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#E8F5E9',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#C8E6C9',
  },
  appliedCouponTextWrap: { flex: 1, paddingRight: 12 },
  appliedCouponLabel: { fontSize: 13, color: '#388E3C', fontWeight: '700', marginBottom: 2 },
  appliedCouponValue: { fontSize: 16, color: '#1B5E20', fontWeight: '800', marginBottom: 4 },
  appliedCouponDesc: { fontSize: 13, color: '#2E7D32', lineHeight: 18 },
  removeCouponBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#F44336' },
  removeCouponText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  availableCoupons: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingTop: 14, paddingBottom: 14 },
  availableText: { fontSize: 16, color: '#222', fontWeight: '600' },
  viewAllText: { fontSize: 16, color: GREEN, fontWeight: '600' },
  viewAllChevron: { fontSize: 16, color: GREEN, fontWeight: '700' },
  instructionInput: {
    minHeight: 104,
    borderWidth: 1,
    borderColor: '#D8D8D0',
    borderRadius: 16,
    backgroundColor: '#F8F9F2',
    padding: 16,
    fontSize: 15,
    color: '#222',
    textAlignVertical: 'top',
  },
  note: { fontSize: 13, lineHeight: 21, color: '#333', marginTop: 10 },
  paymentOption: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: '#D8D8D0',
    borderRadius: 14,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    gap: 18,
    marginBottom: 12,
  },
  paymentText: { fontSize: 17, color: '#222', fontWeight: '600' },
  addProductsDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 96,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E5E5',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  addProductsBtn: {
    backgroundColor: YELLOW,
    borderRadius: 12,
    paddingHorizontal: 48,
    paddingVertical: 14,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
  },
  addProductsDockText: { fontSize: 16, fontWeight: '800', color: '#111' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: 96,
    backgroundColor: GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
  },
  bottomAmount: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bottomPrice: { color: '#fff', fontWeight: '800', fontSize: 20 },
  bottomItems: { color: '#fff', fontSize: 15, opacity: 0.95 },
  placeBtn: { backgroundColor: YELLOW, paddingHorizontal: 26, minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  placeText: { fontSize: 15, fontWeight: '900', color: '#111' },
  modalDim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  orderSheet: { backgroundColor: '#fff', maxHeight: '88%', borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: 'hidden' },
  orderScroll: { maxHeight: 520 },
  orderScrollContent: { paddingBottom: 28 },
  orderHeader: { backgroundColor: GREEN, alignItems: 'center', paddingVertical: 16 },
  orderHeaderText: { color: '#fff', fontWeight: '800', fontSize: 20 },
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#e5e5e5', backgroundColor: '#fafafa' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#eee' },
  th: { flex: 1, textAlign: 'center', paddingVertical: 11, fontWeight: '800', fontSize: 12, color: '#333' },
  td: { flex: 1, textAlign: 'center', paddingVertical: 11, fontSize: 12, color: '#333' },
  productTd: { flex: 2, textAlign: 'left', fontWeight: '700', paddingLeft: 4 },
  previewAmounts: { paddingHorizontal: 16, paddingVertical: 18, borderTopWidth: 1, borderTopColor: '#e8e8e8', marginTop: 8 },
  walletRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16, marginBottom: 8 },
  walletText: { fontSize: 16, color: '#333', flex: 1 },
  walletAmt: { fontWeight: '800', color: '#111' },
  sheetActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  sheetBtn: { flex: 1, minHeight: 54, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cancelPay: { backgroundColor: '#E92700' },
  payBtn: { backgroundColor: YELLOW },
  sheetBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  sheetBtnPayText: { color: '#111' },
  couponSheetRoot: { flex: 1, justifyContent: 'flex-end' },
  couponSheetBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  couponSheetPanel: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    maxHeight: '72%',
    paddingHorizontal: 18,
    paddingTop: 10,
    elevation: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  couponSheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D0D0D0',
    marginBottom: 14,
  },
  couponSheetHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  couponSheetHeadTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  couponSheetDivider: { height: StyleSheet.hairlineWidth, backgroundColor: '#D8D8D8', marginBottom: 8 },
  couponSheetLoading: { paddingVertical: 48, alignItems: 'center', justifyContent: 'center' },
  couponSheetScroll: { maxHeight: 420 },
  couponSheetListPad: { paddingBottom: 24, paddingTop: 8 },
  couponSheetEmpty: { textAlign: 'center', color: '#777', fontSize: 16, paddingVertical: 36 },
  couponListCard: {
    borderWidth: 1,
    borderColor: BORDER_LIGHT,
    borderRadius: 12,
    backgroundColor: '#fff',
    marginBottom: 14,
    padding: 14,
  },
  couponListCardInner: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  couponListCardMain: { flex: 1, paddingRight: 12 },
  couponListTitle: { fontSize: 16, fontWeight: '800', color: '#111', marginBottom: 6 },
  couponListCode: { fontSize: 15, fontWeight: '700', color: COUPON_CODE_GREEN, marginBottom: 6 },
  couponListDesc: { fontSize: 14, color: '#666', lineHeight: 20, marginBottom: 8 },
  couponListMin: { fontSize: 14, color: '#555' },
  couponListApply: {
    backgroundColor: YELLOW,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    minWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponListApplyTxt: { fontSize: 14, fontWeight: '800', color: '#111' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  changeModalBox: { backgroundColor: '#F8F9F4', borderRadius: 24, width: '100%', overflow: 'hidden', padding: 20, elevation: 20 },
  changeHeader: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  changeTitle: { fontSize: 24, fontWeight: '800', color: '#448AFF', flex: 1, textAlign: 'center', marginLeft: 24 },
  closeModalBtn: { padding: 4 },
  changeBody: { alignItems: 'center', marginBottom: 32 },
  changeIconCircle: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#FFF3E0', justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  changeMsg: { fontSize: 18, color: '#333', textAlign: 'center', lineHeight: 26, paddingHorizontal: 10, fontWeight: '600' },
  changeActions: { flexDirection: 'row', gap: 16 },
  changeBtn: { flex: 1, height: 54, borderRadius: 12, justifyContent: 'center', alignItems: 'center', elevation: 2 },
  btnNo: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#F44336' },
  btnYes: { backgroundColor: '#4CAF50' },
  btnNoText: { color: '#F44336', fontSize: 18, fontWeight: '800' },
  btnYesText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
