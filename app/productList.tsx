import appConfigSvc from '@/services/appConfigService';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../components/AuthContext';
import SessionModeSelectionModal from '../components/SessionModeSelectionModal';
import { useColorScheme } from '../hooks/useColorScheme';
import type { AppTheme } from '../models/homePageAPIModel/HomePageAPIModel';
import { apiService } from '../services/apiService';
import { logger } from '../src/services/logger';
import { resolveHomeTheme, type ResolvedHomeTheme } from '../utils/homeTheme';
import {
  extractProductList,
  extractProductMainCategories,
  extractProductSubCategories,
  isSessionComplete,
  normalizeStoredUserSession,
} from '../utils/sessionHelpers';
import { getDeviceId, getPrefSessionId, getUserSession } from '../utils/sessionStorage';

/** Theme from app-version config (`appConfigSvc`); avoids prop/closure issues inside navigator screen render props. */
const StoredAppThemeContext = createContext<AppTheme | null>(null);

type Params = {
  categoryId?: string;
  productMainCategoryId?: string;
  categoryName?: string;
};

const SEARCH_TITLE = 'Search your products...';
/** Flutter `Constant.ORDER_TYPE_SUBSCRIPTION` — adjust if your backend uses another label */
const ORDER_TYPE_SUBSCRIPTION = 'Subscription';
const FROM_FAV = 'Favorites';
const FROM_FAV_CATEGORY_ID = '-2';
const DIRECT_GRID_TITLES = new Set(['Top Selling', 'New Products', 'Featured Products']);
const MAIN_CATEGORY_RAIL_HORIZONTAL_PADDING = 8;
const MAIN_CATEGORY_CHIP_GAP = 8;
const SUB_CATEGORY_CHIP_GAP = 8;

type SelectedDateSlot = { date: string; slotName: string };

type SelectedCartProduct = {
  qty: number;
  productId: string;
  productVariationId: string;
  selectedDateSlots?: SelectedDateSlot[];
};

type DeliverySlotOption = {
  id: string;
  name: string;
  isInactiveVisible: boolean;
  isActive: boolean;
  validationMsg?: string | null;
  raw: any;
};

type CalendarSheetState = {
  visible: boolean;
  item: any | null;
  key: string;
  month: Date;
  selectedDates: string[];
  dateSlots: SelectedDateSlot[];
  activeDate: string;
  slots: DeliverySlotOption[];
  loadingSlots: boolean;
  minDateKey?: string;
  maxDateKey?: string;
  slotMessage?: string;
};

type FavoriteProductPatch = {
  userFavourite: boolean;
  userFavorite: boolean;
  isFavorite: boolean;
  isFavourite: boolean;
};

const emptyCalendarSheet: CalendarSheetState = {
  visible: false,
  item: null,
  key: '',
  month: new Date(),
  selectedDates: [],
  dateSlots: [],
  activeDate: '',
  slots: [],
  loadingSlots: false,
  minDateKey: undefined,
  maxDateKey: undefined,
  slotMessage: undefined,
};

function productShowsSubscribe(item: any): boolean {
  return item?.enableForSubscription === true || item?.enable_for_subscription === true;
}

function isProductPurchasable(item: any): boolean {
  if (item?.enabled === false) return false;
  const qty = item?.stockQuantity ?? item?.stock_quantity;
  return qty == null || qty > 0;
}

function getProductFavoriteValue(item: any): boolean {
  return Boolean(
    item?.userFavourite ??
    item?.userFavorite ??
    item?.isFavourite ??
    item?.isFavorite ??
    false,
  );
}

function favoriteProductPatch(value: boolean): FavoriteProductPatch {
  return {
    userFavourite: value,
    userFavorite: value,
    isFavorite: value,
    isFavourite: value,
  };
}

function deliveryBannerLine(deliveryType?: string): string {
  const d = (deliveryType ?? '').toLowerCase();
  if (d.includes('insta')) return 'Instant Delivery Order';
  if (d.includes('schedule') || d.includes('multi days') || d.includes('multiple')) {
    return 'Scheduled Delivery Order';
  }
  if (d.includes('single')) return 'Single Day Delivery Order';
  return '';
}

function isScheduledDeliveryType(deliveryType?: string): boolean {
  const d = (deliveryType ?? '').toLowerCase();
  return d.includes('schedule') || d.includes('multiple') || d.includes('multi days') || d.includes('multidays');
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function formatDateKey(date: Date): string {
  return `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}`;
}

function formatDateChip(dateKey: string, slotName?: string): string {
  const [dd, mm, yyyy] = dateKey.split('-').map(Number);
  const d = new Date(yyyy, mm - 1, dd);
  const label = d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return slotName ? `${label} (${slotName})` : label;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function compareDateKeys(a: string, b: string): number {
  const [ad, am, ay] = a.split('-').map(Number);
  const [bd, bm, by] = b.split('-').map(Number);
  return new Date(ay, am - 1, ad).getTime() - new Date(by, bm - 1, bd).getTime();
}

function getMonthCells(month: Date): (Date | null)[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: first.getDay() }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(month.getFullYear(), month.getMonth(), day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function slotDisplayName(slot: any): string {
  return String(
    slot?.deliverySlotDeliveryName ??
    slot?.deliverySlotName ??
    slot?.deliverySlot ??
    slot?.slotName ??
    slot?.name ??
    '',
  ).trim();
}

function normalizeDeliverySlots(payload: any): DeliverySlotOption[] {
  const root = payload?.response ?? payload?.data?.response ?? payload?.data ?? payload;
  const list =
    root?.deliverySlot ??
    root?.deliverySlotList ??
    root?.deliverySlots ??
    root?.slotList ??
    payload?.deliverySlot ??
    [];
  return (Array.isArray(list) ? list : [])
    .map((slot: any, idx: number) => {
      const name = slotDisplayName(slot);
      return {
        id: String(slot?.deliverySlotId ?? slot?.id ?? name ?? idx),
        name,
        isInactiveVisible: slot?.deliverySlotInActiveView === true,
        isActive: slot?.deliverySlotActiveStatus !== false,
        validationMsg: slot?.deliverySlotValidationMsg ?? slot?.deliverySlotMessage ?? null,
        raw: slot,
      };
    })
    .filter((slot) => slot.name.length > 0);
}

function parseDeliverySlotMeta(payload: any): { minDateKey?: string; maxDateKey?: string; slotMessage?: string } {
  const root = payload?.response ?? payload?.data?.response ?? payload?.data ?? payload;
  const startDate = root?.deliverySlotListMap?.startDate ?? root?.deliverySlotList?.startDate ?? null;
  const maxDays = Number(root?.maxDaysAllow ?? root?.productMaxDaysAllow ?? root?.productPostpaidMaxDaysAllow ?? root?.maxDays ?? 0);
  const slotMessage = String(
    root?.deliverySlotMessage ?? root?.deliverySlotValidationMsg ?? root?.message ?? '',
  ).trim() || undefined;

  const parsedMin = startDate ? new Date(startDate) : undefined;
  const minDateKey = parsedMin && !Number.isNaN(parsedMin.getTime()) ? formatDateKey(parsedMin) : undefined;
  const maxDateKey = minDateKey && maxDays > 0 && parsedMin
    ? formatDateKey(new Date(parsedMin.getFullYear(), parsedMin.getMonth(), parsedMin.getDate() + maxDays - 1))
    : undefined;

  return { minDateKey, maxDateKey, slotMessage };
}

function uniqueSortedDates(dates: string[]): string[] {
  return Array.from(new Set(dates)).sort(compareDateKeys);
}

async function resolveSearchSessionId(storedSession: Record<string, any> | null): Promise<string> {
  const flat = normalizeStoredUserSession(storedSession);
  const fromSession = flat?.sessionId ?? flat?.userSessionId ?? flat?.usersID ?? flat?.userId;
  if (fromSession != null && String(fromSession).length > 0) return String(fromSession);
  const pref = await getPrefSessionId();
  if (pref) return pref;
  return getDeviceId();
}

export default function ProductListPage() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme ?? 'light';
  const insets = useSafeAreaInsets();

  const { authToken, isGuest } = useAuth();
  const params = useLocalSearchParams<Params>();

  // HomePage.tsx pattern: keep config theme separately, then resolve theme from API + config.
  const [configTheme, setConfigTheme] = useState<AppTheme | null>(null);
  const [homePageData, setHomePageData] = useState<any>(null);

  const routeCatId = String(params.categoryId ?? '0');
  const routeMainCatId = String(params.productMainCategoryId ?? '0');
  const routeTitle = String(params.categoryName ?? 'Products');

  const [productMainCategoryId, setProductMainCategoryId] = useState(routeMainCatId);
  const [categoryTitle, setCategoryTitle] = useState(routeTitle);

  const [storedSession, setStoredSession] = useState<Record<string, any> | null>(null);
  const [sessionModalVisible, setSessionModalVisible] = useState(false);
  const openSessionModal = useCallback(() => setSessionModalVisible(true), []);

  /** Full-page loader only for the first screen bootstrap. */
  const [initialLoading, setInitialLoading] = useState(true);
  /** Grid-only loader when main/sub category or search changes. */
  const [productsLoading, setProductsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [mainCategories, setMainCategories] = useState<any[]>([]);

  const [subCategories, setSubCategories] = useState<any[]>([]);
  const [selectedMainIndex, setSelectedMainIndex] = useState(0);
  const [selectedSubIndex, setSelectedSubIndex] = useState(0);
  const latestProductRequestRef = useRef(0);

  // console.log(
  //   'SubProductowseCategories',
  //   JSON.stringify(subCategories, null, 2)
  // );

  const [products, setProducts] = useState<any[]>([]);
  const [selected, setSelected] = useState<Record<string, SelectedCartProduct>>({});
  const [cartBusy, setCartBusy] = useState(false);
  const [processingFavorites, setProcessingFavorites] = useState<Set<string>>(() => new Set());
  const [calendarSheet, setCalendarSheet] = useState<CalendarSheetState>(emptyCalendarSheet);

  const [searchDraft, setSearchDraft] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  /** FlatList ref for the horizontal main category rail. */
  const flatListRef = useRef<FlatList<any>>(null);
  const subFlatListRef = useRef<FlatList<any>>(null);

  /**
   * Measured width per chip index. FlatList cell onLayout `x` is relative to the
   * cell (usually 0), so scroll offsets are derived from cumulative widths.
   */
  const categoryChipLayoutsRef = useRef<Record<number, { width: number }>>({});
  const subChipLayoutsRef = useRef<Record<number, { width: number }>>({});

  /** Visible width of the horizontal category rails (from FlatList onLayout). */
  const categoryViewportWidthRef = useRef(0);
  const subCategoryViewportWidthRef = useRef(0);
  const [categoryEndSpacerWidth, setCategoryEndSpacerWidth] = useState(0);
  const [subCategoryEndSpacerWidth, setSubCategoryEndSpacerWidth] = useState(0);

  const getAverageChipWidth = useCallback((layoutsRef: React.MutableRefObject<Record<number, { width: number }>>) => {
    const widths = Object.values(layoutsRef.current).map((layout) => layout.width);
    if (!widths.length) return 120;
    return widths.reduce((sum, width) => sum + width, 0) / widths.length;
  }, []);

  /**
   * Scroll offset that places the chip at `index` at the left edge of the rail.
   * Array order is unchanged — only the scroll position moves.
   */
  const getRailScrollOffset = useCallback((
    index: number,
    layoutsRef: React.MutableRefObject<Record<number, { width: number }>>,
    chipGap: number,
  ) => {
    if (index <= 0) return 0;

    const fallbackWidth = getAverageChipWidth(layoutsRef);
    let offset = 0;

    for (let chipIndex = 0; chipIndex < index; chipIndex += 1) {
      const measuredWidth = layoutsRef.current[chipIndex]?.width;
      offset += (measuredWidth ?? fallbackWidth) + chipGap;
    }

    return Math.max(0, offset);
  }, [getAverageChipWidth]);

  const getRailContentWidth = useCallback((
    itemCount: number,
    layoutsRef: React.MutableRefObject<Record<number, { width: number }>>,
    chipGap: number,
    endSpacerWidth: number,
  ) => {
    if (!itemCount) return 0;

    const fallbackWidth = getAverageChipWidth(layoutsRef);
    let width = MAIN_CATEGORY_RAIL_HORIZONTAL_PADDING * 2;

    for (let chipIndex = 0; chipIndex < itemCount; chipIndex += 1) {
      const measuredWidth = layoutsRef.current[chipIndex]?.width;
      width += measuredWidth ?? fallbackWidth;
      if (chipIndex < itemCount - 1) {
        width += chipGap;
      }
    }

    return width + endSpacerWidth;
  }, [getAverageChipWidth]);

  const getClampedRailScrollOffset = useCallback((
    index: number,
    itemCount: number,
    layoutsRef: React.MutableRefObject<Record<number, { width: number }>>,
    chipGap: number,
    viewportWidthRef: React.MutableRefObject<number>,
    endSpacerWidth: number,
  ) => {
    const fallbackWidth = getAverageChipWidth(layoutsRef);
    let widthBefore = 0;
    for (let chipIndex = 0; chipIndex < index; chipIndex += 1) {
      const measuredWidth = layoutsRef.current[chipIndex]?.width;
      widthBefore += (measuredWidth ?? fallbackWidth) + chipGap;
    }
    const targetWidth = layoutsRef.current[index]?.width ?? fallbackWidth;

    const viewportWidth = viewportWidthRef.current;
    const targetOffset = viewportWidth > 0
      ? Math.max(0, widthBefore - MAIN_CATEGORY_RAIL_HORIZONTAL_PADDING)
      : getRailScrollOffset(index, layoutsRef, chipGap);

    if (!viewportWidth) return targetOffset;

    const maxOffset = Math.max(
      0,
      getRailContentWidth(itemCount, layoutsRef, chipGap, endSpacerWidth) - viewportWidth,
    );
    return Math.min(targetOffset, maxOffset);
  }, [getAverageChipWidth, getRailContentWidth, getRailScrollOffset]);

  const getClampedMainCategoryScrollOffset = useCallback((index: number) => (
    getClampedRailScrollOffset(
      index,
      mainCategories.length,
      categoryChipLayoutsRef,
      MAIN_CATEGORY_CHIP_GAP,
      categoryViewportWidthRef,
      categoryEndSpacerWidth,
    )
  ), [categoryEndSpacerWidth, getClampedRailScrollOffset, mainCategories.length]);

  const getClampedSubCategoryScrollOffset = useCallback((index: number) => (
    getClampedRailScrollOffset(
      index,
      subCategories.length,
      subChipLayoutsRef,
      SUB_CATEGORY_CHIP_GAP,
      subCategoryViewportWidthRef,
      subCategoryEndSpacerWidth,
    )
  ), [getClampedRailScrollOffset, subCategories.length, subCategoryEndSpacerWidth]);

  const updateRailEndSpacerWidth = useCallback((
    itemCount: number,
    layoutsRef: React.MutableRefObject<Record<number, { width: number }>>,
    viewportWidthRef: React.MutableRefObject<number>,
    setEndSpacerWidth: React.Dispatch<React.SetStateAction<number>>,
    lastChipWidth?: number,
  ) => {
    const viewportWidth = viewportWidthRef.current;
    const measuredLastChipWidth =
      lastChipWidth ?? layoutsRef.current[itemCount - 1]?.width ?? 0;

    if (!viewportWidth || !measuredLastChipWidth) return;

    const nextWidth = Math.max(
      0,
      viewportWidth - measuredLastChipWidth - (MAIN_CATEGORY_RAIL_HORIZONTAL_PADDING * 2),
    );

    setEndSpacerWidth((currentWidth) => (
      Math.abs(currentWidth - nextWidth) < 1 ? currentWidth : nextWidth
    ));
  }, []);

  const updateCategoryEndSpacerWidth = useCallback((lastChipWidth?: number) => {
    updateRailEndSpacerWidth(
      mainCategories.length,
      categoryChipLayoutsRef,
      categoryViewportWidthRef,
      setCategoryEndSpacerWidth,
      lastChipWidth,
    );
  }, [mainCategories.length, updateRailEndSpacerWidth]);

  const updateSubCategoryEndSpacerWidth = useCallback((lastChipWidth?: number) => {
    updateRailEndSpacerWidth(
      subCategories.length,
      subChipLayoutsRef,
      subCategoryViewportWidthRef,
      setSubCategoryEndSpacerWidth,
      lastChipWidth,
    );
  }, [subCategories.length, updateRailEndSpacerWidth]);

  const scrollRailIntoView = useCallback((
    listRef: React.RefObject<FlatList<any> | null>,
    index: number,
    itemCount: number,
    layoutsRef: React.MutableRefObject<Record<number, { width: number }>>,
    getClampedOffset: (chipIndex: number) => number,
    scrollIntoView: (chipIndex: number, retryCount?: number) => void,
    retryCount = 0,
  ) => {
    if (index < 0 || index >= itemCount) return;

    const hasTargetWidth = layoutsRef.current[index]?.width != null;
    const hasAllPreviousWidths = index === 0 || Array.from({ length: index }, (_, chipIndex) => chipIndex)
      .every((chipIndex) => layoutsRef.current[chipIndex]?.width != null);

    const targetOffset = getClampedOffset(index);

    requestAnimationFrame(() => {
      try {
        listRef.current?.scrollToIndex({
          index,
          animated: retryCount === 0,
          viewPosition: 0.5,
        });
      } catch {
        listRef.current?.scrollToOffset({
          offset: targetOffset,
          animated: retryCount === 0,
        });
      }

      if ((!hasTargetWidth || !hasAllPreviousWidths) && retryCount < 12) {
        setTimeout(() => {
          scrollIntoView(index, retryCount + 1);
        }, 120);
      }
    });
  }, []);

  const scrollMainCategoryIntoView = useCallback((index: number, retryCount = 0) => {
    scrollRailIntoView(
      flatListRef,
      index,
      mainCategories.length,
      categoryChipLayoutsRef,
      getClampedMainCategoryScrollOffset,
      scrollMainCategoryIntoView,
      retryCount,
    );
  }, [getClampedMainCategoryScrollOffset, mainCategories.length, scrollRailIntoView]);

  const scrollSubCategoryIntoView = useCallback((index: number, retryCount = 0) => {
    scrollRailIntoView(
      subFlatListRef,
      index,
      subCategories.length,
      subChipLayoutsRef,
      getClampedSubCategoryScrollOffset,
      scrollSubCategoryIntoView,
      retryCount,
    );
  }, [getClampedSubCategoryScrollOffset, scrollRailIntoView, subCategories.length]);

  // Load config theme like HomePage.tsx — resolve immediately from stored config,
  // then fetch home page data in parallel (non-blocking for the UI).
  useEffect(() => {
    let cancelled = false;

    const loadTheme = async () => {
      const t = await appConfigSvc.getSelectedTheme();
      if (cancelled) return;
      setConfigTheme((t as AppTheme | null) ?? null);
      // Theme is resolved — clear the loading gate immediately so the UI renders.
    };

    void loadTheme();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load home page data for theme accent colours — runs in parallel, non-blocking.
  useEffect(() => {
    let cancelled = false;

    const loadHomePageForTheme = async () => {
      try {
        const homePageRes = isGuest
          ? await apiService.getHomePageDataPublic()
          : await apiService.getHomePageData(authToken ?? '');

        if (cancelled) return;

        if (homePageRes.success && homePageRes.data) {
          setHomePageData(homePageRes.data);
        } else {
          setHomePageData(null);
        }
      } catch {
        if (cancelled) return;
        setHomePageData(null);
      }
    };

    if (configTheme !== null) {
      void loadHomePageForTheme();
    }

    return () => {
      cancelled = true;
    };
  }, [authToken, configTheme, isGuest]);

  useEffect(() => {
    setProductMainCategoryId(routeMainCatId);
    setCategoryTitle(routeTitle);
  }, [routeCatId, routeMainCatId, routeTitle]);

  useEffect(() => {
    categoryChipLayoutsRef.current = {};
    setCategoryEndSpacerWidth(0);
  }, [mainCategories]);

  useEffect(() => {
    subChipLayoutsRef.current = {};
    setSubCategoryEndSpacerWidth(0);
  }, [subCategories]);

  useEffect(() => {
    if (mainCategories.length > 0 && selectedMainIndex >= 0) {
      // Defer so the FlatList has time to render before we scroll.
      const t = setTimeout(() => scrollMainCategoryIntoView(selectedMainIndex), 50);
      return () => clearTimeout(t);
    }
  }, [selectedMainIndex, mainCategories.length, scrollMainCategoryIntoView]);

  useEffect(() => {
    if (subCategories.length > 0 && selectedSubIndex >= 0) {
      const t = setTimeout(() => scrollSubCategoryIntoView(selectedSubIndex), 50);
      return () => clearTimeout(t);
    }
  }, [selectedSubIndex, scrollSubCategoryIntoView, subCategories.length]);

  // Re-anchor after rail content width settles (late image/text/layout measurements).
  useEffect(() => {
    if (mainCategories.length > 0 && selectedMainIndex >= 0) {
      const t = setTimeout(() => scrollMainCategoryIntoView(selectedMainIndex), 50);
      return () => clearTimeout(t);
    }
  }, [categoryEndSpacerWidth, mainCategories.length, scrollMainCategoryIntoView, selectedMainIndex]);

  useEffect(() => {
    if (subCategories.length > 0 && selectedSubIndex >= 0) {
      const t = setTimeout(() => scrollSubCategoryIntoView(selectedSubIndex), 50);
      return () => clearTimeout(t);
    }
  }, [scrollSubCategoryIntoView, selectedSubIndex, subCategories.length, subCategoryEndSpacerWidth]);

  /** Re-anchor rails after product refresh — ListHeader remount no longer resets these. */
  useEffect(() => {
    if (productsLoading) return;

    const timer = setTimeout(() => {
      if (mainCategories.length > 0 && selectedMainIndex >= 0) {
        scrollMainCategoryIntoView(selectedMainIndex);
      }
      if (subCategories.length > 0 && selectedSubIndex >= 0) {
        scrollSubCategoryIntoView(selectedSubIndex);
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [
    productsLoading,
    selectedMainIndex,
    selectedSubIndex,
    mainCategories.length,
    subCategories.length,
    scrollMainCategoryIntoView,
    scrollSubCategoryIntoView,
  ]);


  const normalizedSession = useMemo(
    () => normalizeStoredUserSession(storedSession),
    [storedSession],
  );

  const deliveryKind = useMemo(() => {
    const dt = normalizedSession?.deliveryType != null ? String(normalizedSession.deliveryType) : '';
    const d = dt.trim().toLowerCase();
    if (d.includes('insta')) return 'insta';
    if (d.includes('single')) return 'single';
    return 'schedule';
  }, [normalizedSession]);

  const getItemKey = useCallback(
    (item: any) => String(item?.id ?? item?.productId ?? item?.productID ?? item?.product_id ?? ''),
    [],
  );

  const selectedCount = useMemo(() => Object.keys(selected).length, [selected]);

  const selectedTotal = useMemo(() => {
    const priceOf = (item: any) => {
      const raw = item?.price ?? item?.productPrice ?? item?.mrp ?? item?.productMRP ?? item?.amount ?? 0;
      const num = Number(String(raw).replace(/[^0-9.-]+/g, ''));
      return Number.isNaN(num) ? 0 : num;
    };
    return Object.entries(selected).reduce((sum, [key, cartItem]) => {
      const product = products.find((p) => getItemKey(p) === key);
      if (!product) return sum;
      return sum + (priceOf(product) * (cartItem.qty ?? 0));
    }, 0);
  }, [products, selected, getItemKey]);

  const selectedTotalLabel = useMemo(() => {
    return `₹${selectedTotal.toFixed(2)}`;
  }, [selectedTotal]);

  const isSubscriptionFlow =
    routeTitle === ORDER_TYPE_SUBSCRIPTION ||
    routeTitle.trim().toLowerCase() === 'subscription';
  const isFavoritesMode = routeTitle === FROM_FAV || routeCatId === FROM_FAV_CATEGORY_ID;

  const fetchDeliverySlotsForDate = useCallback(
    async (dateKey: string, productId: string) => {
      setCalendarSheet((prev) => ({ ...prev, loadingSlots: true, slots: [], slotMessage: undefined }));
      try {
        logger.debug('ProductList', 'Date selected, fetching delivery slots', {
          deliveryDate: dateKey,
          productId,
          isGuest,
          isSubscription: isSubscriptionFlow && !isGuest,
        });
        const res = await apiService.getDeliverySlots({
          authToken: isGuest ? null : authToken,
          isGuest,
          isSubscription: isSubscriptionFlow && !isGuest,
          deliveryDate: dateKey,
          productId,
        });
        const slots = normalizeDeliverySlots(res.data);
        const meta = parseDeliverySlotMeta(res.data);

        logger.debug('ProductList', 'Delivery slot API response', {
          success: res.success,
          error: res.error,
          responsecode: res.data?.responsecode,
          slots: slots.map((slot) => slot.name),
          meta,
        });

        if (!res.success || !res.data) {
          Alert.alert('Delivery slot', res.error || meta.slotMessage || 'Delivery slot not available.');
          setCalendarSheet((prev) => ({ ...prev, slots: [], loadingSlots: false, ...meta }));
          return;
        }
        if (!slots.length) {
          Alert.alert('Delivery slot', meta.slotMessage || 'Delivery slot not available.');
        }
        setCalendarSheet((prev) => ({
          ...prev,
          slots,
          loadingSlots: false,
          ...meta,
        }));
      } catch (e) {
        Alert.alert('Delivery slot', e instanceof Error ? e.message : 'Failed to load delivery slots.');
        setCalendarSheet((prev) => ({ ...prev, slots: [], loadingSlots: false }));
      }
    },
    [authToken, isGuest, isSubscriptionFlow],
  );

  const openMultiDateCalendar = useCallback(
    (item: any, key: string, productId: string) => {
      const existing = selected[key]?.selectedDateSlots ?? [];
      const selectedDates = uniqueSortedDates(existing.map((x) => x.date));
      const activeDate = selectedDates[selectedDates.length - 1] ?? '';
      setCalendarSheet({
        ...emptyCalendarSheet,
        visible: true,
        item,
        key,
        month: new Date(),
        selectedDates,
        dateSlots: existing,
        activeDate,
      });
      if (activeDate) {
        void fetchDeliverySlotsForDate(activeDate, productId);
      }
    },
    [fetchDeliverySlotsForDate, selected],
  );

  const proceedToBuy = useCallback(
    (item: any) => {
      const key = getItemKey(item);
      if (!key) return;

      if (!isSessionComplete(normalizedSession)) {
        openSessionModal();
        return;
      }

      // For single delivery, require date + slot (Flutter behavior).
      if (deliveryKind === 'single') {
        const d = String(normalizedSession?.deliveryDate ?? normalizedSession?.orderDate ?? '').trim();
        const s = String(normalizedSession?.deliverySlot ?? normalizedSession?.deliverySlotName ?? '').trim();
        if (!d || !s) {
          openSessionModal();
          return;
        }
      }

      const minQ = Number(item?.minQuantity ?? item?.min_quantity ?? 1);
      const nextQty = minQ && minQ > 0 ? minQ : 1;
      const productId = String(item?.id ?? item?.productId ?? item?.productID ?? key);
      const productVariationId = String(item?.productVariationId ?? item?.variationId ?? item?.productVariationID ?? '0');

      if (isScheduledDeliveryType(String(normalizedSession?.deliveryType ?? '')) && deliveryKind === 'schedule') {
        openMultiDateCalendar(item, key, productId);
        return;
      }

      setSelected((prev) => ({
        ...prev,
        [key]: {
          qty: prev[key]?.qty ?? nextQty,
          productId,
          productVariationId,
        },
      }));
    },
    [deliveryKind, getItemKey, normalizedSession, openMultiDateCalendar, openSessionModal],
  );

  const toggleCalendarDate = useCallback(
    (date: Date) => {
      const dateKey = formatDateKey(date);
      const alreadySelected = calendarSheet.selectedDates.includes(dateKey);

      const productId = String(
        calendarSheet.item?.id ??
        calendarSheet.item?.productId ??
        calendarSheet.item?.productID ??
        calendarSheet.key,
      );
      setCalendarSheet((prev) => {
        const completedDates = new Set(prev.dateSlots.filter((entry) => entry.slotName).map((entry) => entry.date));

        if (alreadySelected) {
          return {
            ...prev,
            selectedDates: prev.selectedDates.filter((x) => x !== dateKey),
            dateSlots: prev.dateSlots.filter((x) => x.date !== dateKey),
            activeDate: '',
            slots: [],
          };
        }

        const selectedDates = uniqueSortedDates([
          ...prev.selectedDates.filter((selectedDate) => completedDates.has(selectedDate)),
          dateKey,
        ]);

        return {
          ...prev,
          selectedDates,
          activeDate: dateKey,
          slots: [],
        };
      });
      if (!alreadySelected) {
        void fetchDeliverySlotsForDate(dateKey, productId);
      }
    },
    [
      calendarSheet.item,
      calendarSheet.key,
      calendarSheet.selectedDates,
      fetchDeliverySlotsForDate,
    ],
  );

  const selectCalendarSlot = useCallback((slot: DeliverySlotOption) => {
    if (!calendarSheet.activeDate) {
      Alert.alert('Select Dates', 'Please select a delivery date first.');
      return;
    }
    if (slot.isInactiveVisible && !slot.isActive) {
      Alert.alert('Slot Not Available', slot.validationMsg || 'This slot is not available for selected date.');
      return;
    }
    setCalendarSheet((prev) => ({
      ...prev,
      dateSlots: [
        ...prev.dateSlots.filter((x) => x.date !== prev.activeDate),
        { date: prev.activeDate, slotName: slot.name },
      ].sort((a, b) => compareDateKeys(a.date, b.date)),
    }));
  }, [calendarSheet.activeDate]);

  const submitCalendarSelection = useCallback(() => {
    if (!calendarSheet.item || !calendarSheet.key) return;
    if (!calendarSheet.selectedDates.length) {
      Alert.alert('Select Dates', 'Please select delivery date(s).');
      return;
    }
    const missingSlot = calendarSheet.selectedDates.some(
      (date) => !calendarSheet.dateSlots.some((x) => x.date === date && x.slotName),
    );
    if (missingSlot) {
      Alert.alert('Select Dates', 'Please select the delivery slot for the selected date(s)');
      return;
    }
    const item = calendarSheet.item;
    const minQ = Number(item?.minQuantity ?? item?.min_quantity ?? 1);
    const nextQty = minQ && minQ > 0 ? minQ : 1;
    const productId = String(item?.id ?? item?.productId ?? item?.productID ?? calendarSheet.key);
    const productVariationId = String(item?.productVariationId ?? item?.variationId ?? item?.productVariationID ?? '0');
    const selectedDateSlots = calendarSheet.dateSlots.filter((x) => calendarSheet.selectedDates.includes(x.date));

    setSelected((prev) => ({
      ...prev,
      [calendarSheet.key]: {
        qty: prev[calendarSheet.key]?.qty ?? nextQty,
        productId,
        productVariationId,
        selectedDateSlots,
      },
    }));
    setCalendarSheet(emptyCalendarSheet);
  }, [calendarSheet]);

  const decQty = useCallback((key: string) => {
    setSelected((prev) => {
      const cur = prev[key];
      if (!cur) return prev;
      const next = cur.qty - 1;
      if (next <= 0) {
        const { [key]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [key]: { ...cur, qty: next } };
    });
  }, []);

  const incQty = useCallback((key: string) => {
    setSelected((prev) => {
      const cur = prev[key];
      if (!cur) return prev;
      return { ...prev, [key]: { ...cur, qty: cur.qty + 1 } };
    });
  }, []);

  const toggleFavorite = useCallback(async (item: any) => {
    const key = getItemKey(item);
    if (!key || processingFavorites.has(key)) return;

    if (isGuest || !authToken) {
      Alert.alert('Wishlist', 'Please login to manage favorites');
      return;
    }

    const currentFavorite = getProductFavoriteValue(item);
    const nextFavorite = !currentFavorite;
    const productId = String(item?.id ?? item?.productId ?? item?.productID ?? key);
    const productName = String(item?.name ?? item?.productName ?? '');

    setProcessingFavorites((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });

    try {
      const res = await apiService.addToFavorites({
        authToken,
        mode: nextFavorite,
        productId,
        productName,
      });

      if (!res.success) {
        Alert.alert('Wishlist', res.error || 'Failed to update favourites.');
        return;
      }

      setProducts((prev) => {
        if (isFavoritesMode && !nextFavorite) {
          return prev.filter((product) => getItemKey(product) !== key);
        }

        return prev.map((product) => (
          getItemKey(product) === key
            ? { ...product, ...favoriteProductPatch(nextFavorite) }
            : product
        ));
      });
    } catch (e) {
      logger.error('ProductList', 'Failed to toggle favorite', e);
      Alert.alert('Wishlist', 'Failed to update favourites.');
    } finally {
      setProcessingFavorites((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }, [authToken, getItemKey, isFavoritesMode, isGuest, processingFavorites]);

  const addToCart = useCallback(async () => {
    if (!selectedCount || cartBusy) return;
    if (!isSessionComplete(normalizedSession)) {
      openSessionModal();
      return;
    }

    setCartBusy(true);
    try {
      const deliveryDate = String(normalizedSession?.deliveryDate ?? normalizedSession?.orderDate ?? '').trim();
      const deliverySlot = String(normalizedSession?.deliverySlot ?? normalizedSession?.deliverySlotName ?? '').trim();

      const productsPayload = Object.values(selected).map((p) => {
        const selectedDateSlots = p.selectedDateSlots ?? [];
        return {
          productId: p.productId,
          productVariationId: p.productVariationId,
          quantity: p.qty,
          productVariationIdArray: [],
          ...(deliveryKind === 'single' && deliveryDate ? { scheduleDeliveryDays: [deliveryDate] } : {}),
          ...(deliveryKind === 'schedule' && selectedDateSlots.length
            ? {
              scheduleDeliveryDays: selectedDateSlots.map((x) => x.date),
              deliverySlots: selectedDateSlots.map((x) => x.slotName),
              deliverySlotsWithDates: selectedDateSlots,
            }
            : {}),
          ...(deliveryKind === 'schedule' && !selectedDateSlots.length && deliveryDate
            ? { scheduleDeliveryDays: [deliveryDate] }
            : {}),
          ...(deliveryKind === 'schedule' && !selectedDateSlots.length && deliverySlot
            ? { deliverySlots: [deliverySlot] }
            : {}),
          ...(deliveryKind === 'schedule' && !selectedDateSlots.length && deliveryDate && deliverySlot
            ? { deliverySlotsWithDates: [{ date: deliveryDate, slotName: deliverySlot }] }
            : {}),
        };
      });

      const res = await apiService.addToCart({
        authToken: isGuest ? null : authToken,
        isGuest,
        userSession: normalizedSession,
        products: productsPayload,
      });

      if (!res.success) {
        Alert.alert('Add to cart', res.error || 'Failed to add to cart.');
        return;
      }

      setSelected({});
      router.push('/cart');
    } finally {
      setCartBusy(false);
    }
  }, [authToken, cartBusy, deliveryKind, isGuest, normalizedSession, openSessionModal, router, selected, selectedCount]);

  const ht: ResolvedHomeTheme | null = useMemo(() => {
    if (!configTheme) return null;
    const appTheme = homePageData?.response?.appTheme ?? homePageData?.data?.response?.appTheme ?? null;
    // App's selected theme should drive the UI; API theme is fallback only.
    return resolveHomeTheme(configTheme, scheme, appTheme);
  }, [configTheme, homePageData, scheme]);

  const accent = ht?.primary;

  const isSearchMode = routeTitle === SEARCH_TITLE || routeCatId === '-1';
  const isDirectGrid = DIRECT_GRID_TITLES.has(routeTitle);
  const showCategoryRails =
    !isSearchMode &&
    !isDirectGrid &&
    !isSubscriptionFlow &&
    !isFavoritesMode;

  const refreshStoredSession = useCallback(async () => {
    const raw = await getUserSession();
    setStoredSession(raw && typeof raw === 'object' ? (raw as Record<string, any>) : null);
  }, []);

  useEffect(() => {
    void refreshStoredSession();
  }, [refreshStoredSession]);

  const fetchProductGrid = useCallback(
    async (catId: string, subscriptionLoggedIn: boolean) => {
      const requestId = ++latestProductRequestRef.current;
      const startedAt = Date.now();
      const raw = await getUserSession();
      const norm = normalizeStoredUserSession(raw && typeof raw === 'object' ? raw : null);
      const res = await apiService.getProductList({
        authToken: isGuest ? null : authToken,
        isGuest,
        categoryId: catId,
        userSession: norm,
        isSubscription: subscriptionLoggedIn,
      });
      if (!res.success || !res.data) {
        if (requestId !== latestProductRequestRef.current) return;
        logger.warning('ProductList', 'getProductList failed', {
          categoryId: catId,
          durationMs: Date.now() - startedAt,
          error: res.error ?? 'unknown',
        });
        const msg = res.error || 'Failed to load products.';
        setError(msg);
        setProducts([]);
        if (/session not found/i.test(msg) && !isSubscriptionFlow) {
          openSessionModal();
        }
        return;
      }
      if (requestId !== latestProductRequestRef.current) return;
      logger.info('ProductList', 'getProductList success', {
        categoryId: catId,
        durationMs: Date.now() - startedAt,
      });
      const nextProducts = extractProductList(res.data);
      setError(null);
      setProducts(nextProducts);
    },
    [authToken, isGuest, isSubscriptionFlow, openSessionModal],
  );

  const getSubCategoriesForMain = useCallback(async (
    mainId: string,
    loggedIn: boolean,
  ): Promise<any[]> => {
    const subRes = await apiService.getSubCategories({
      authToken: loggedIn ? authToken : null,
      isGuest: !loggedIn,
      productMainCategoryId: mainId,
    });
    if (!subRes.success || !subRes.data) return [];
    return extractProductSubCategories(subRes.data);
  }, [authToken]);

  const fetchFavoriteProducts = useCallback(async () => {
    const tok = authToken && authToken !== 'null' && authToken !== 'undefined' ? authToken : '';
    if (isGuest || !tok) {
      setProducts([]);
      setError('Please login to view favorites.');
      Alert.alert('Favorites', 'Please login to view favorites.');
      return;
    }

    const res = await apiService.getFavorites(tok);
    if (!res.success || !res.data) {
      setProducts([]);
      setError(res.error || 'Failed to load favorites.');
      return;
    }

    setError(null);
    setProducts(extractProductList(res.data).map((product) => ({
      ...product,
      ...favoriteProductPatch(true),
    })));
  }, [authToken, isGuest]);

  const loadCategoryRailsGuest = useCallback(
    async (initialMainId: string, initialCatId: string) => {
      const mainRes = await apiService.getMainCategories({
        authToken: null,
        isGuest: true,
      });
      if (!mainRes.success || !mainRes.data) {
        setError(mainRes.error || 'Failed to load categories.');
        setMainCategories([]);
        setSubCategories([]);
        return;
      }
      const mains = extractProductMainCategories(mainRes.data);
      let mIdx = mains.findIndex((m) => String(m.productMainCategoryId ?? '') === initialMainId);
      if (mIdx < 0) mIdx = 0;

      setMainCategories(mains);
      setSelectedMainIndex(mIdx);

      const mainId = mains.length > 0
        ? String(mains[mIdx].productMainCategoryId ?? mains[mIdx].id ?? '')
        : '';
      setProductMainCategoryId(mainId);

      if (!mainId) return;

      let subs = await getSubCategoriesForMain(mainId, false);
      if (!subs.length) {
        setError('Failed to load subcategories.');
        setSubCategories([]);
        return;
      }

      if (!subs.length) {
        setSubCategories([]);
        setError('No subcategories available.');
        return;
      }

      let sIdx = subs.findIndex((s) => String(s.productCategoryId ?? '') === initialCatId);
      if (sIdx < 0 || initialCatId === '0') sIdx = 0;

      setSubCategories(subs);
      setSelectedSubIndex(sIdx);
      const subId = String(subs[sIdx].productCategoryId ?? '');

      await fetchProductGrid(subId, false);
    },
    [fetchProductGrid, getSubCategoriesForMain],
  );

  const loadCategoryRailsLoggedIn = useCallback(async (initialMainId: string, initialCatId: string) => {
    const mainRes = await apiService.getMainCategories({
      authToken,
      isGuest: false,
    });
    if (!mainRes.success || !mainRes.data) {
      setError(mainRes.error || 'Failed to load categories.');
      setMainCategories([]);
      setSubCategories([]);
      return;
    }
    const mains = extractProductMainCategories(mainRes.data);
    let mIdx = mains.findIndex((m) => String(m.productMainCategoryId ?? '') === initialMainId);
    if (mIdx < 0) mIdx = 0;

    setMainCategories(mains);
    setSelectedMainIndex(mIdx);

    const mainId = mains.length > 0
      ? String(mains[mIdx].productMainCategoryId ?? mains[mIdx].id ?? '')
      : '';
    setProductMainCategoryId(mainId);

    if (!mainId) return;

    let subs = await getSubCategoriesForMain(mainId, true);
    if (!subs.length) {
      setError('Failed to load subcategories.');
      setSubCategories([]);
      return;
    }

    if (!subs.length) {
      setSubCategories([]);
      setError('No subcategories available.');
      return;
    }

    let sIdx = subs.findIndex((s) => String(s.productCategoryId ?? '') === initialCatId);
    if (sIdx < 0 || initialCatId === '0') sIdx = 0;

    setSubCategories(subs);
    setSelectedSubIndex(sIdx);
    const subId = String(subs[sIdx].productCategoryId ?? '');

    await fetchProductGrid(subId, false);
  }, [authToken, fetchProductGrid, getSubCategoriesForMain]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
      setInitialLoading(true);
      setError(null);
      const raw = await getUserSession();
      setStoredSession(raw && typeof raw === 'object' ? (raw as Record<string, any>) : null);
      const norm = normalizeStoredUserSession(raw && typeof raw === 'object' ? raw : null);

      if (cancelled) return;

      /* ----- Search ----- */
      if (isSearchMode) {
        if (!isSessionComplete(norm)) {
          setSessionModalVisible(true);
          setInitialLoading(false);
          setProducts([]);
          return;
        }
        setInitialLoading(false);
        setProducts([]);
        return;
      }

      /* ----- Subscription ----- */
      if (isSubscriptionFlow) {
        if (isGuest) {
          if (!isSessionComplete(norm)) {
            setSessionModalVisible(true);
            setInitialLoading(false);
            return;
          }
          await fetchProductGrid(routeCatId, false);
        } else {
          const tok = authToken && authToken !== 'null' ? authToken : '';
          if (!tok) {
            setSessionModalVisible(true);
            setInitialLoading(false);
            return;
          }
          await fetchProductGrid(routeCatId, true);
        }
        if (!cancelled) setInitialLoading(false);
        return;
      }

      /* ----- Featured / Top / New — skip rails ----- */
      if (isFavoritesMode) {
        await fetchFavoriteProducts();
        if (!cancelled) setInitialLoading(false);
        return;
      }

      if (isDirectGrid) {
        if (!isSessionComplete(norm)) {
          setSessionModalVisible(true);
          setInitialLoading(false);
          return;
        }
        await fetchProductGrid(routeCatId, false);
        if (!cancelled) setInitialLoading(false);
        return;
      }

      /* ----- Default category browse ----- */
      if (isGuest) {
        if (!isSessionComplete(norm)) {
          setSessionModalVisible(true);
          setInitialLoading(false);
          return;
        }
        await loadCategoryRailsGuest(routeMainCatId, routeCatId);
        if (!cancelled) setInitialLoading(false);
        return;
      }

      if (!isSessionComplete(norm)) {
        setSessionModalVisible(true);
        setInitialLoading(false);
        return;
      }

      await loadCategoryRailsLoggedIn(routeMainCatId, routeCatId);
      if (!cancelled) setInitialLoading(false);
      } catch (e) {
        logger.error('ProductList', 'Initial load failed', e);
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load products.');
          setProducts([]);
        }
      } finally {
        if (!cancelled) setInitialLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    authToken,
    fetchFavoriteProducts,
    fetchProductGrid,
    isDirectGrid,
    isFavoritesMode,
    isGuest,
    isSearchMode,
    isSubscriptionFlow,
    loadCategoryRailsGuest,
    loadCategoryRailsLoggedIn,
    refreshTick,
    routeCatId,
    routeMainCatId,
    routeTitle,
  ]);

  const onSessionSaved = useCallback(
    (session: any) => {
      const next = session && typeof session === 'object' ? session : null;
      setStoredSession(next);
      setSessionModalVisible(false);
      setRefreshTick((t) => t + 1);
    },
    [],
  );

  const submitSearch = useCallback(async () => {
    const q = searchDraft.trim();
    if (!q) {
      Alert.alert('Search', 'Enter a product name.');
      return;
    }
    const norm = normalizeStoredUserSession(storedSession);
    if (!isSessionComplete(norm)) {
      openSessionModal();
      return;
    }
    setProductsLoading(true);
    setError(null);
    const sessionId = await resolveSearchSessionId(storedSession);
    const res = await apiService.productSearch({
      sessionId,
      productSearch: q,
      authToken: isGuest ? null : authToken,
    });
    setProductsLoading(false);
    if (!res.success || !res.data) {
      setProducts([]);
      setError(res.error || 'Search failed.');
      return;
    }
    setProducts(extractProductList(res.data));
  }, [authToken, isGuest, openSessionModal, searchDraft, storedSession]);

  const onPressMainCategory = useCallback(async (index: number) => {
    const item = mainCategories[index];
    if (!item) return;

    // Keep the original category order intact. Selection changes first, then
    // the rail scrolls so the selected chip becomes the first visible chip.
    setSelectedMainIndex(index);
    scrollMainCategoryIntoView(index);

    const mainId = String(item.productMainCategoryId ?? item.id ?? '');
    setProductMainCategoryId(mainId);
    setCategoryTitle(String(item.productMainCategoryName ?? item.name ?? categoryTitle));

    setError(null);
    setProductsLoading(true);
    try {
      const subs = await getSubCategoriesForMain(mainId, !isGuest);
      if (!subs.length) {
        setSubCategories([]);
        setError('No subcategories.');
        return;
      }

      // Load first subcategory's products by default
      setSubCategories(subs);
      setSelectedSubIndex(0);
      scrollSubCategoryIntoView(0);
      const subId = String(subs[0].productCategoryId ?? '');
      await fetchProductGrid(subId, false);
    } finally {
      setProductsLoading(false);
    }
  }, [categoryTitle, fetchProductGrid, getSubCategoriesForMain, isGuest, mainCategories, scrollMainCategoryIntoView, scrollSubCategoryIntoView]);

  const onPressSubCategory = useCallback(async (index: number) => {
    const item = subCategories[index];
    if (!item) return;

    setSelectedSubIndex(index);
    scrollSubCategoryIntoView(index);

    const subId = String(item.productCategoryId ?? '');
    setError(null);
    setProductsLoading(true);
    try {
      await fetchProductGrid(subId, false);
    } finally {
      setProductsLoading(false);
    }
  }, [fetchProductGrid, scrollSubCategoryIntoView, subCategories]);

  const banner = normalizedSession
    ? deliveryBannerLine(String(normalizedSession.deliveryType ?? ''))
    : '';

  const cartBadge = String(
    homePageData?.response?.cartCount ??
    homePageData?.data?.response?.cartCount ??
    homePageData?.response?.cartGroceryCount ??
    homePageData?.data?.response?.cartGroceryCount ??
    '',
  ).trim();

  const { width } = Dimensions.get('window');
  const gridPad = 12;
  const gap = 10;
  const colWidth = (width - gridPad * 2 - gap) / 2;

  /**
   * Category rails live outside the product FlatList so product refresh does not
   * remount them or reset horizontal scroll offsets.
   */
  const categoryRailsSection = useMemo(() => {
    if (!ht) return null;

    return (
      <View style={{ backgroundColor: ht.pageBg }}>
        {banner.length > 0 &&
          normalizedSession &&
          !isSearchMode &&
          !isSubscriptionFlow && (
            <View style={styles.bannerOuter}>
              <View
                style={[
                  styles.bannerInner,
                  { backgroundColor: ht.featuredTint, shadowColor: ht.primaryDark },
                ]}
              >
                <Text style={[styles.bannerText, { color: '#000' }]}>{banner}</Text>
              </View>
            </View>
          )}
        {showCategoryRails && mainCategories.length > 0 && (
          <View
            style={[
              styles.railSection,
              {
                backgroundColor: ht.surface,
                borderBottomColor: ht.border,
              },
            ]}
          >
            {/* <Text
              style={[
                styles.railLabel,
                { color: colors.textSecondary },
              ]}
            >
              Browse categories
            </Text> */}

            <FlatList
              ref={flatListRef}
              data={mainCategories}
              horizontal
              onContentSizeChange={() => {
                scrollMainCategoryIntoView(selectedMainIndex);
              }}
              onLayout={(event) => {
                categoryViewportWidthRef.current = event.nativeEvent.layout.width;
                updateCategoryEndSpacerWidth();
              }}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.railScrollPad}
              extraData={selectedMainIndex}
              initialNumToRender={mainCategories.length}
              maxToRenderPerBatch={mainCategories.length}
              removeClippedSubviews={false}
              windowSize={Math.max(5, mainCategories.length)}
              keyExtractor={(item, idx) => `main-${item.productMainCategoryId ?? item.id ?? idx}`}
              onScrollToIndexFailed={(info) => {
                // scrollToIndex needs fixed layouts; dynamic chips use offset instead.
                const wait = new Promise<void>((resolve) => setTimeout(resolve, 100));
                void wait.then(() => {
                  flatListRef.current?.scrollToOffset({
                    offset: getClampedMainCategoryScrollOffset(info.index),
                    animated: true,
                  });
                  scrollMainCategoryIntoView(info.index);
                });
              }}
              ListFooterComponent={<View style={{ width: categoryEndSpacerWidth }} />}

              renderItem={({ item, index }) => {
                const mid = String(item.productMainCategoryId ?? item.id ?? '');
                const label = String(item.productMainCategoryName ?? item.name ?? mid);
                const image = item.productMainCategoryImageUrl || item.productMainCategoryWebImageUrl;
                const sel = index === selectedMainIndex;

                return (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[
                      styles.chip,
                      sel
                        ? [
                          styles.chipSelMain,
                          {
                            backgroundColor: accent,
                            borderColor: accent,
                          },
                        ]
                        : [styles.chipIdleMain, { backgroundColor: ht.surface, borderColor: ht.border }],
                    ]}
                    onLayout={(event) => {
                      const { width: chipWidth } = event.nativeEvent.layout;
                      const previousWidth = categoryChipLayoutsRef.current[index]?.width;
                      categoryChipLayoutsRef.current[index] = { width: chipWidth };

                      if (index === mainCategories.length - 1) {
                        updateCategoryEndSpacerWidth(chipWidth);
                      }

                      if (
                        index === selectedMainIndex &&
                        (previousWidth == null || Math.abs(previousWidth - chipWidth) > 1)
                      ) {
                        scrollMainCategoryIntoView(index);
                      }
                    }}
                    onPress={() => void onPressMainCategory(index)}
                  >
                    <Image
                      source={{ uri: image }}
                      style={styles.chipImage}
                      resizeMode="cover"
                    />

                    <Text
                      style={[
                        styles.chipText,
                        sel ? { color: ht.toolbarText, fontWeight: '800' } : { color: ht.text },
                      ]}
                    >
                      {label.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        )}

        {showCategoryRails && subCategories.length > 0 && (
          <View style={[styles.railSection, { backgroundColor: ht.surface, borderBottomColor: ht.border }]}>
            <FlatList
              ref={subFlatListRef}
              data={subCategories}
              horizontal
              onContentSizeChange={() => {
                scrollSubCategoryIntoView(selectedSubIndex);
              }}
              onLayout={(event) => {
                subCategoryViewportWidthRef.current = event.nativeEvent.layout.width;
                updateSubCategoryEndSpacerWidth();
              }}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.railScrollPad}
              extraData={selectedSubIndex}
              initialNumToRender={subCategories.length}
              maxToRenderPerBatch={subCategories.length}
              removeClippedSubviews={false}
              windowSize={Math.max(5, subCategories.length)}
              keyExtractor={(item, idx) => `sub-${item.productCategoryId ?? item.id ?? idx}`}
              onScrollToIndexFailed={(info) => {
                const wait = new Promise<void>((resolve) => setTimeout(resolve, 100));
                void wait.then(() => {
                  subFlatListRef.current?.scrollToOffset({
                    offset: getClampedSubCategoryScrollOffset(info.index),
                    animated: true,
                  });
                  scrollSubCategoryIntoView(info.index);
                });
              }}
              ListFooterComponent={<View style={{ width: subCategoryEndSpacerWidth }} />}
              renderItem={({ item, index }) => {
                const sid = String(item.productCategoryId ?? '');
                const label = String(item.productCategoryName ?? sid);
                const imageUrl = item.productCategoryImageUrl;
                const sel = index === selectedSubIndex;

                return (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[
                      styles.chipSub,
                      sel
                        ? { backgroundColor: ht.featuredTint, borderColor: ht.featuredTint }
                        : { backgroundColor: ht.surface, borderColor: ht.border },
                      { flexDirection: 'row', alignItems: 'center' },
                    ]}
                    onLayout={(event) => {
                      const { width: chipWidth } = event.nativeEvent.layout;
                      const previousWidth = subChipLayoutsRef.current[index]?.width;
                      subChipLayoutsRef.current[index] = { width: chipWidth };

                      if (index === subCategories.length - 1) {
                        updateSubCategoryEndSpacerWidth(chipWidth);
                      }

                      if (
                        index === selectedSubIndex &&
                        (previousWidth == null || Math.abs(previousWidth - chipWidth) > 1)
                      ) {
                        scrollSubCategoryIntoView(index);
                      }
                    }}
                    onPress={() => void onPressSubCategory(index)}
                  >
                    {imageUrl ? (
                      <Image source={{ uri: imageUrl }} style={styles.chipImage} resizeMode="cover" />
                    ) : null}
                    <Text
                      style={[styles.chipText, sel ? { color: ht.text, fontWeight: '800' } : { color: ht.text }]}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        )}
      </View>
    );
  }, [
    accent,
    banner,
    categoryEndSpacerWidth,
    getClampedMainCategoryScrollOffset,
    getClampedSubCategoryScrollOffset,
    ht,
    isSearchMode,
    isSubscriptionFlow,
    mainCategories,
    normalizedSession,
    onPressMainCategory,
    onPressSubCategory,
    scrollMainCategoryIntoView,
    scrollSubCategoryIntoView,
    selectedMainIndex,
    selectedSubIndex,
    showCategoryRails,
    subCategories,
    subCategoryEndSpacerWidth,
    updateCategoryEndSpacerWidth,
    updateSubCategoryEndSpacerWidth,
  ]);

  const renderProduct = useCallback(
    ({ item }: { item: any }) => {
      const purchasable = isProductPurchasable(item);
      const showSub = productShowsSubscribe(item) && !isSubscriptionFlow;
      const title = item.name ?? item.productName ?? 'Product';
      const price = item.price ?? item.productPrice ?? '—';
      const unit = [item.netWeight ?? item.productNetWeight, item.metric ?? item.productMetric]
        .filter((x: any) => x != null && String(x).trim() !== '')
        .join('');
      const key = getItemKey(item);
      const sel = key ? selected[key] : undefined;
      const isFavorite = getProductFavoriteValue(item);
      const favoriteBusy = key ? processingFavorites.has(key) : false;
      return (
        <View
          style={[
            styles.card,
            {
              width: colWidth,
              backgroundColor: ht!.surface,
              shadowColor: ht!.text,
              opacity: purchasable ? 1 : 0.72,
            },
          ]}
        >
          <View style={styles.cardImageWrap}>
            <Image
              source={{
                uri: item.imageUrl || item.imageURL || 'https://via.placeholder.com/120',
              }}
              style={styles.cardImage}
              resizeMode="contain"
            />
            <TouchableOpacity
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
              disabled={favoriteBusy}
              style={[
                styles.wishBtn,
                {
                  backgroundColor: ht!.surface,
                  borderColor: isFavorite ? ht!.badge : ht!.border,
                  opacity: favoriteBusy ? 0.65 : 1,
                },
              ]}
              onPress={() => void toggleFavorite(item)}
            >
              {favoriteBusy ? (
                <ActivityIndicator size="small" color={isFavorite ? ht!.badge : ht!.border} />
              ) : (
                <Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={18} color={isFavorite ? ht!.badge : ht!.border} />
              )}
            </TouchableOpacity>
            {!purchasable ? (
              <View style={styles.stockOverlay}>
                <Text style={[styles.stockOverlayText, { color: '#F39C12' }]}>Out of Stock</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.cardBody}>
            <Text style={[styles.cardTitle, { color: ht!.text }]} numberOfLines={2}>
              {title}
            </Text>
            <Text style={[styles.cardPrice, { color: ht!.text }]}>
              ₹{price}{unit ? `/${unit}` : ''}
            </Text>
          </View>
          {sel ? (
            <View style={styles.qtyRow}>
              {deliveryKind === 'schedule' ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Change delivery dates"
                  style={[styles.calendarBtn, { borderColor: ht!.border, backgroundColor: ht!.surface }]}
                  onPress={() => openMultiDateCalendar(item, key, sel.productId)}
                >
                  <Ionicons name="calendar-outline" size={20} color={ht!.primary} />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.qtyBtn, { borderColor: ht!.border, backgroundColor: ht!.surface }]}
                onPress={() => decQty(key)}
              >
                <Text style={[styles.qtyBtnText, { color: ht!.text }]}>−</Text>
              </TouchableOpacity>
              <View style={[styles.qtyMid, { borderColor: ht!.border, backgroundColor: ht!.featuredTint }]}>
                <Text style={styles.qtyMidText}>{sel.qty}</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.qtyBtn, { borderColor: ht!.border, backgroundColor: ht!.surface }]}
                onPress={() => incQty(key)}
              >
                <Text style={[styles.qtyBtnText, { color: ht!.text }]}>+</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.cardActions}>
              {showSub ? (
                <TouchableOpacity
                  activeOpacity={0.88}
                  accessibilityRole="button"
                  accessibilityLabel="Subscribe"
                  style={[
                    styles.subscribeBtn,
                    { backgroundColor: ht!.primary },
                    !purchasable ? styles.btnDisabled : null,
                  ]}
                  onPress={() => {
                    if (isGuest) {
                      Alert.alert('Subscribe', 'Please log in to subscribe.');
                      return;
                    }
                    router.push({
                      pathname: '/subscription',
                      params: { product: JSON.stringify(item) },
                    });
                  }}
                  disabled={!purchasable}
                >
                  <Text style={[styles.subscribeText, { color: ht!.toolbarText }]}>Subscribe</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                activeOpacity={0.88}
                disabled={!purchasable}
                accessibilityRole="button"
                accessibilityLabel="Buy"
                style={[
                  styles.buyBtn,
                  { backgroundColor: purchasable ? ht!.featuredTint : ht!.border },
                  showSub ? styles.buyBtnHalf : styles.buyBtnFull,
                ]}
                onPress={() => proceedToBuy(item)}
              >
                <Text style={styles.buyText}>Buy</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      );
    },
    [colWidth, decQty, deliveryKind, getItemKey, ht, incQty, isGuest, isSubscriptionFlow, openMultiDateCalendar, proceedToBuy, processingFavorites, router, selected, toggleFavorite],
  );

  return (
    <StoredAppThemeContext.Provider value={configTheme}>
      {!ht ? (
        <View style={styles.container} />
      ) : (
        <View style={[styles.container, { backgroundColor: ht!.pageBg }]}>
          <StatusBar style="light" />

            <>
              {/* Home-style blue chrome */}
              <View style={[styles.topChrome, { backgroundColor: ht!.primary, paddingTop: insets.top }]}>
                <View style={styles.headerRow}>
                  <TouchableOpacity
                    onPress={() => router.back()}
                    hitSlop={14}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    style={styles.headerBackTouch}
                    activeOpacity={0.85}
                  >
                    <MaterialCommunityIcons name="arrow-left" size={26} color={ht!.toolbarText || '#FFFFFF'} />
                  </TouchableOpacity>

                  {!isSearchMode ? (
                    <Text style={[styles.headerTitle, { color: ht!.toolbarText }]} numberOfLines={1}>
                      {categoryTitle}
                    </Text>
                  ) : (
                    <View
                      style={[
                        styles.searchPill,
                        {
                          flex: 1,
                          marginLeft: 6,
                          backgroundColor: ht!.surface,
                          borderColor: ht!.border,
                          borderWidth: 1,
                          shadowColor: ht!.text,
                        },
                      ]}
                    >
                      <Ionicons name="search-outline" size={20} color={ht!.textSecondary} style={styles.searchPillIcon} />
                      <TextInput
                        value={searchDraft}
                        onChangeText={setSearchDraft}
                        placeholder="Search for product name"
                        placeholderTextColor={ht!.textSecondary}
                        style={[styles.searchPillInput, { color: ht!.text }]}
                        returnKeyType="search"
                        onSubmitEditing={() => void submitSearch()}
                      />
                    </View>
                  )}

                  {!isSearchMode ? (
                    <View style={styles.headerSideSlot}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel="Search"
                        style={styles.headerIconTouch}
                        onPress={() =>
                          router.push({
                            pathname: '/productList',
                            params: {
                              categoryId: '-1',
                              productMainCategoryId,
                              categoryName: SEARCH_TITLE,
                            },
                          })
                        }
                      >
                        <Ionicons name="search-outline" size={22} color={ht!.toolbarText} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel="Cart"
                        style={styles.headerIconTouch}
                        onPress={() => router.push('/cart')}
                      >
                        <Ionicons name="cart-outline" size={22} color={ht!.toolbarText} />
                        {cartBadge && cartBadge !== '0' ? (
                          <View style={[styles.cartBadge, { backgroundColor: ht!.badge }]}>
                            <Text style={[styles.cartBadgeText, { color: ht!.toolbarText }]}>
                              {cartBadge.length > 2 ? '9+' : cartBadge}
                            </Text>
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={{ flex: 1 }}>
                  {categoryRailsSection}
                  <FlatList
                    data={products}
                    keyExtractor={(item, idx) => String(item?.id ?? item?.productId ?? idx)}
                    numColumns={2}
                    style={{ flex: 1 }}
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled
                    removeClippedSubviews={false}
                    extraData={{ productsLoading, error, selected, processingFavorites }}
                    columnWrapperStyle={products.length > 0 ? { gap, paddingHorizontal: gridPad } : undefined}
                    contentContainerStyle={[
                      styles.gridContent,
                      {
                        paddingBottom: insets.bottom + 96,
                        gap,
                        flexGrow: 1,
                      },
                    ]}
                    renderItem={renderProduct}
                    ListEmptyComponent={
                      (initialLoading || productsLoading) ? (
                        <View style={styles.centerWide}>
                          <ActivityIndicator size="large" color={ht!.primary} />
                          <Text style={[styles.loadingOverlayText, { color: ht!.textSecondary, marginTop: 12 }]}>
                            Loading products…
                          </Text>
                        </View>
                      ) : error ? (
                        <View style={styles.centerWide}>
                          <Ionicons name="alert-circle-outline" size={40} color={ht!.badge} style={{ marginBottom: 8 }} />
                          <Text style={[styles.emptyTitle, { color: ht!.badge, textAlign: 'center' }]}>
                            {error}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.centerWide}>
                          <View style={[styles.emptyIconWrap, { backgroundColor: ht!.featuredTint }]}>
                            <Ionicons name="cube-outline" size={40} color={ht!.primary} />
                          </View>
                          <Text style={[styles.emptyTitle, { color: ht!.text }]}>
                            {isSearchMode ? 'Search products' : 'Nothing here yet'}
                          </Text>
                          <Text style={[styles.emptyHint, { color: ht!.textSecondary }]}>
                            {isSearchMode
                              ? 'Type a name in the search bar above, then tap Search on the keyboard.'
                              : 'Try another category or check back later.'}
                          </Text>
                        </View>
                      )
                    }
                  />

                  

                  {/* <TouchableOpacity
                    activeOpacity={0.9}
                    accessibilityRole="button"
                    accessibilityLabel="Menu"
                    style={[
                      styles.menuFab,
                      {
                        backgroundColor: ht!.primary,
                        bottom: Math.max(insets.bottom, 10) + 14,
                      },
                    ]}
                    onPress={() => Alert.alert('Menu', 'Wire menu / drawer opening here.')}
                  >
                    <Ionicons name="menu" size={20} color={ht!.toolbarText} />
                    <Text style={[styles.menuFabText, { color: ht!.toolbarText }]}>MENU</Text>
                  </TouchableOpacity> */}

                  {selectedCount > 0 ? (
                    <View style={[styles.cartBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
                      <View style={styles.cartBarInner}>
                        <View style={styles.cartBarSummaryWrap}>
                          <Ionicons name="cart-outline" size={18} color="#111" style={styles.cartBarSummaryIcon} />
                          <Text style={styles.cartBarSummaryText}>
                            {selectedTotalLabel} {selectedCount} item{selectedCount === 1 ? '' : 's'}
                          </Text>
                        </View>
                        <TouchableOpacity
                          activeOpacity={0.9}
                          disabled={cartBusy}
                          style={[styles.cartBarBtn, { backgroundColor: ht!.primary, opacity: cartBusy ? 0.7 : 1 }]}
                          onPress={addToCart}
                        >
                          <Text style={[styles.cartBarBtnText, { color: ht!.toolbarText }]}>
                            {cartBusy ? 'PLEASE WAIT…' : 'ADD TO CART'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : null}
                </View>

              <Modal
                visible={calendarSheet.visible}
                transparent
                animationType="slide"
                onRequestClose={() => setCalendarSheet(emptyCalendarSheet)}
              >
                {/* Container scrim forcing everything to stack from the bottom up */}
                <View style={[styles.modalScrim, { flex: 1, justifyContent: 'flex-end' }]}>
                  <TouchableOpacity
                    activeOpacity={1}
                    style={[styles.modalScrimTouch, StyleSheet.absoluteFillObject]}
                    onPress={() => setCalendarSheet(emptyCalendarSheet)}
                  />

                  {/* Main Sheet Wrapper:
          - 'height: auto' and 'flex: 0' force it to shrink-wrap its content.
          - Padding adapts cleanly depending on whether bottom buttons are present.
        */}
                  <View
                    style={[
                      styles.calendarSheet,
                      {
                        height: 'auto',
                        flex: 0,
                        paddingBottom: calendarSheet.dateSlots.length > 0 ? 0 : 24,
                      },
                    ]}
                  >
                    {/* Main Content Body */}
                    <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
                      <Text style={styles.calendarTitle}>Select Dates</Text>

                      {/* Selected Dates Chips Section */}
                      {calendarSheet.dateSlots.length > 0 ? (
                        <ScrollView
                          style={[styles.selectedDateScroll, { maxHeight: 120 }]}
                          contentContainerStyle={styles.selectedDateWrap}
                          nestedScrollEnabled
                          showsVerticalScrollIndicator={calendarSheet.dateSlots.length > 4}
                        >
                          {calendarSheet.dateSlots.map((entry) => (
                            <TouchableOpacity
                              key={`${entry.date}-${entry.slotName}`}
                              activeOpacity={0.85}
                              style={styles.selectedDateChip}
                              onPress={() => {
                                setCalendarSheet((prev) => ({ ...prev, activeDate: entry.date }));
                                const productId = String(
                                  calendarSheet.item?.id ??
                                  calendarSheet.item?.productId ??
                                  calendarSheet.item?.productID ??
                                  calendarSheet.key,
                                );
                                void fetchDeliverySlotsForDate(entry.date, productId);
                              }}
                            >
                              <Text style={styles.selectedDateChipText}>
                                {formatDateChip(entry.date, entry.slotName)}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      ) : null}

                      {/* Month Navigation Header */}
                      <View style={{ width: '100%', paddingHorizontal: 4, marginBottom: 10 }}>
                        {/* Row 1: prev-arrow  Month Year  next-arrow */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <TouchableOpacity
                            activeOpacity={0.6}
                            style={{
                              width: 36, height: 36, borderRadius: 18,
                              borderWidth: 2, borderColor: '#279B05',
                              alignItems: 'center', justifyContent: 'center',
                              backgroundColor: '#fff',
                            }}
                            onPress={() =>
                              setCalendarSheet((prev) => ({
                                ...prev,
                                month: new Date(prev.month.getFullYear(), prev.month.getMonth() - 1, 1),
                              }))
                            }
                          >
                            <Text style={{ fontSize: 18, fontWeight: '900', color: '#279B05', marginTop: -1 }}>{'◀'}</Text>
                          </TouchableOpacity>

                          <Text style={{ fontSize: 17, fontWeight: '700', color: '#222' }}>
                            {calendarSheet.month.toLocaleDateString('en-US', { month: 'long' })}{' '}
                            {calendarSheet.month.getFullYear()}
                          </Text>

                          <TouchableOpacity
                            activeOpacity={0.6}
                            style={{
                              width: 36, height: 36, borderRadius: 18,
                              borderWidth: 2, borderColor: '#279B05',
                              alignItems: 'center', justifyContent: 'center',
                              backgroundColor: '#fff',
                            }}
                            onPress={() =>
                              setCalendarSheet((prev) => ({
                                ...prev,
                                month: new Date(prev.month.getFullYear(), prev.month.getMonth() + 1, 1),
                              }))
                            }
                          >
                            <Text style={{ fontSize: 18, fontWeight: '900', color: '#279B05', marginTop: -1 }}>{'▶'}</Text>
                          </TouchableOpacity>
                        </View>

                        {/* Row 2: Today shortcut centered */}
                        <View style={{ alignItems: 'center', marginTop: 6 }}>
                          <TouchableOpacity
                            activeOpacity={0.85}
                            style={{
                              paddingHorizontal: 20,
                              paddingVertical: 5,
                              borderRadius: 20,
                              backgroundColor: '#279B05',
                            }}
                            onPress={() => {
                              const today = new Date();
                              const todayKey = formatDateKey(today);
                              const productId = String(
                                calendarSheet.item?.id ??
                                calendarSheet.item?.productId ??
                                calendarSheet.item?.productID ??
                                calendarSheet.key,
                              );
                              setCalendarSheet((prev) => {
                                const alreadySelected = prev.selectedDates.includes(todayKey);
                                const selectedDates = alreadySelected
                                  ? prev.selectedDates
                                  : [...prev.selectedDates, todayKey];
                                return {
                                  ...prev,
                                  month: new Date(today.getFullYear(), today.getMonth(), 1),
                                  selectedDates,
                                  activeDate: todayKey,
                                  slots: [],
                                };
                              });
                              void fetchDeliverySlotsForDate(todayKey, productId);
                            }}
                          >
                            <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>Today</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Days of the Week Header */}
                      <View style={styles.weekRow}>
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                          <Text key={`${day}-${idx}`} style={styles.weekCell}>
                            {day}
                          </Text>
                        ))}
                      </View>

                      {/* Calendar Days Grid */}
                      <View style={styles.calendarGrid}>
                        {getMonthCells(calendarSheet.month).map((date, idx) => {
                          if (!date) return <View key={`blank-${idx}`} style={styles.dayCell} />;
                          const dateKey = formatDateKey(date);
                          const isSelected = calendarSheet.selectedDates.includes(dateKey);
                          const isToday = formatDateKey(new Date()) === dateKey;
                          const disabled = Boolean(
                            startOfDay(date).getTime() < startOfDay(new Date()).getTime() ||
                            (calendarSheet.minDateKey &&
                              compareDateKeys(dateKey, calendarSheet.minDateKey) < 0),
                          );
                          return (
                            <TouchableOpacity
                              key={dateKey}
                              activeOpacity={0.85}
                              style={styles.dayCell}
                              disabled={disabled}
                              onPress={() => toggleCalendarDate(date)}
                            >
                              <View
                                style={[
                                  styles.dayCircle,
                                  isSelected ? styles.daySelected : null,
                                  isToday && !isSelected ? styles.dayToday : null,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.dayText,
                                    disabled ? styles.dayTextDisabled : null,
                                    isSelected ? styles.dayTextSelected : null,
                                    isToday && !isSelected ? styles.dayTextToday : null,
                                  ]}
                                >
                                  {date.getDate()}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {/* Dynamic Delivery Slots Container:
              Only mounts and expands the layout height when an active date is selected.
            */}
                      {calendarSheet.activeDate ? (
                        <View
                          style={{
                            marginTop: 8,
                            marginBottom: calendarSheet.dateSlots.length > 0 ? 25 : 16,
                          }}
                        >
                          <Text style={styles.slotTitle}>Select your delivery slot :</Text>
                          {calendarSheet.slotMessage ? (
                            <Text style={styles.slotMessageText}>{calendarSheet.slotMessage}</Text>
                          ) : null}
                          <View style={styles.slotWrap}>
                            {calendarSheet.loadingSlots ? (
                              <ActivityIndicator color={ht!.primary} style={styles.slotLoader} />
                            ) : calendarSheet.slots.length > 0 ? (
                              calendarSheet.slots.map((slot) => {
                                const selectedSlot = calendarSheet.dateSlots.some(
                                  (entry) =>
                                    entry.date === calendarSheet.activeDate &&
                                    entry.slotName === slot.name,
                                );
                                return (
                                  <TouchableOpacity
                                    key={slot.id}
                                    activeOpacity={0.85}
                                    style={[
                                      styles.slotPill,
                                      selectedSlot
                                        ? { backgroundColor: ht!.primary, borderColor: ht!.primary }
                                        : null,
                                    ]}
                                    onPress={() => selectCalendarSlot(slot)}
                                  >
                                    <Text
                                      style={[
                                        styles.slotText,
                                        selectedSlot ? { color: ht!.toolbarText } : null,
                                      ]}
                                    >
                                      {slot.name}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })
                            ) : (
                              <Text style={styles.noSlotsText}>
                                {calendarSheet.slotMessage ?? 'No slots available'}
                              </Text>
                            )}
                          </View>
                        </View>
                      ) : null}
                    </View>

                    {/* Action Buttons Footer:
            Only pops into existence when at least one valid slot entry is logged.
          */}
                    {calendarSheet.dateSlots.length > 0 ? (
                      <View style={styles.sheetActionFooter}>
                        <View style={styles.sheetActionRow}>
                          <TouchableOpacity
                            activeOpacity={0.9}
                            style={[styles.sheetActionBtn, styles.cancelBtn]}
                            onPress={() => setCalendarSheet(emptyCalendarSheet)}
                          >
                            <Text style={styles.sheetActionText}>Cancel</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            activeOpacity={0.9}
                            style={[styles.sheetActionBtn, styles.submitBtn]}
                            onPress={submitCalendarSelection}
                          >
                            <Text style={[styles.sheetActionText, { color: '#000' }]}>Submit</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Modal>

              <SessionModeSelectionModal
                visible={sessionModalVisible}
                onClose={() => setSessionModalVisible(false)}
                onSaved={onSessionSaved}
              />
            </>
        </View>
      )}
    </StoredAppThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topChrome: {
    paddingBottom: 10,
    paddingHorizontal: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  headerSideSlot: {
    width: 92,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
  },
  headerBackTouch: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  headerIconTouch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 4,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  searchPillIcon: { marginRight: 8 },
  searchPillInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  bannerOuter: {
    paddingHorizontal: 12,
    // paddingTop: 10,
    paddingBottom: 6,
  },
  bannerInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  bannerText: {
    flexShrink: 1,
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.2,
  },
  railSection: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingTop: 5,
    paddingBottom: 5,
  },
  railLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 10,
    paddingHorizontal: 14,
    opacity: 0.85,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
  },
  sectionHeadTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  countBadge: {
    minWidth: 30,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontWeight: '800',
    fontSize: 13,
  },
  chipSub: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 5,
    marginRight: 8,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  chipSubSel: {
  },
  chipTextSelDark: { fontWeight: '800' },
  center: { padding: 24, alignItems: 'center', justifyContent: 'center' },
  centerWide: {
    flexGrow: 1,
    paddingVertical: 40,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 280,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyHint: {
    marginTop: 4,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
    opacity: 0.9,
  },
  gridContent: {
    paddingTop: 4,
  },
  card: {
    borderRadius: 5,
    // paddingHorizontal: 12,
    borderWidth: 0,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 4,
    overflow: 'hidden',

  },
  cardImageWrap: {
    // borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 10,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: 112,

  },
  stockOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  stockOverlayText: {
    fontSize: 14,
    fontWeight: '900',
  },
  wishBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardBody: {
    paddingHorizontal: 8,
    flexShrink: 1,
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: { fontSize: 13, fontWeight: '800' },
  cardPrice: { fontSize: 16, fontWeight: '800' },
  cardActions: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'stretch',
    // gap: 8,
  },
  subscribeBtn: {
    flex: 1,
    minHeight: 44,
    // borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscribeText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  buyBtn: {
    flex: 1,
    minHeight: 44,
    // borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyBtnHalf: {
    flex: 1,
  },
  buyBtnFull: {
    flex: 1,
  },
  buyText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.2,
    color: '#000',
  },
  btnDisabled: {
    opacity: 0.55,
  },

  menuFab: {
    position: 'absolute',
    right: 14,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  menuFabText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  qtyRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  calendarBtn: {
    width: 42,
    minHeight: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '900',
  },
  qtyMid: {
    minWidth: 56,
    minHeight: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyMidText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#000',
  },

  cartBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingTop: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ddd',
  },
  cartBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cartBarSummaryWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  cartBarSummaryIcon: {
    marginTop: 1,
  },
  cartBarSummaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
  },
  cartBarBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBarBtnText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  chipImage: {
    width: 34,
    height: 34,
    borderRadius: 17,
    marginRight: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: MAIN_CATEGORY_CHIP_GAP,
    borderRadius: 5,
    // REMOVE any fixed 'width' here
    // Use 'alignSelf' to ensure it only takes up needed space
    alignSelf: 'flex-start',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  chipIdleMain: {
    borderWidth: 1,
  },
  chipSelMain: {
    borderWidth: 1,
  },
  chipText: {
    // REMOVE any fixed 'width' or 'maxWidth' here
    fontSize: 14,
    marginLeft: 8, // Space between image and text
  },
  chipTextSel: {
  },
  railScrollPad: {
    paddingHorizontal: MAIN_CATEGORY_RAIL_HORIZONTAL_PADDING,
    paddingBottom: 6,
  },
  modalScrim: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  modalScrimTouch: {
    flex: 0,
    height: 40,
  },
  calendarSheet: {
    flex: 1,
    backgroundColor: '#F7FBF1',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    flexDirection: 'column',
    overflow: 'hidden',
  },
  calendarSheetContent: {
    flex: 1,
  },
  calendarTitle: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '900',
    color: '#1B211C',
    marginBottom: 12,
  },
  selectedDateScroll: {
    maxHeight: 120,
    marginBottom: 12,
    borderRadius: 8,
  },
  selectedDateWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  selectedDateChip: {
    width: '48%',
    minHeight: 52,
    backgroundColor: '#BDE1FF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedDateChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111',
    textAlign: 'center',
    lineHeight: 18,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginBottom: 12,
    width: '100%',
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#737A72',
  },
  monthNavBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekCell: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: '#737A72',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: {
    backgroundColor: '#279B05',
  },
  dayToday: {
    borderWidth: 1,
    borderColor: '#279B05',
  },
  dayText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#000',
  },
  dayTextDisabled: {
    color: '#A7ADA5',
  },
  dayTextSelected: {
    color: '#fff',
  },
  dayTextToday: {
    color: '#000',
  },
  slotTitle: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '900',
    color: '#1B211C',
    marginBottom: 10,
  },
  slotMessageText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#6B6E6B',
    marginBottom: 10,
  },
  slotWrap: {
    minHeight: 46,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  slotLoader: {
    marginLeft: 8,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    pointerEvents: 'none',
  },
  loadingOverlayText: {
    marginTop: 10,
    fontWeight: '600',
  },
  slotPill: {
    minWidth: 112,
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7A9AC',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  slotText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#000',
  },
  noSlotsText: {
    color: '#737A72',
    fontWeight: '700',
    paddingVertical: 10,
  },
  sheetActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  sheetActionFooter: {
    paddingHorizontal: 20,
    paddingBottom: 5,
    paddingTop: 12,
    backgroundColor: '#F7FBF1',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  sheetActionBtn: {
    flex: 1,
    minHeight: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: '#E92700',
  },
  submitBtn: {
    backgroundColor: '#FFCB2B',
  },
  sheetActionText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#fff',
  },
});




