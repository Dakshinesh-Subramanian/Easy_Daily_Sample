import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { apiClient } from '../src/services/api';
import { logger } from '../src/services/logger';
import {
  classifyDeliveryForProductList,
  normalizeStoredUserSession,
} from '../utils/sessionHelpers';
import { getDeviceId, getPrefSessionId } from '../utils/sessionStorage';
import { UrlConfigManager } from '../utils/UrlConfigManager';

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  status?: number;
}

export interface LoginResponse {
  responsecode: string;
  message: string;
  response: {
    token: string;
    user: {
      id: string;
      name: string;
      email: string;
      // Add other user fields as needed
    };
  };
}

class ApiService {
  private onUnauthorized: (() => void) | null = null;

  /**
   * Register a handler that will be called when any API returns 401/403.
   * This should typically clear session + navigate to login.
   */
  setUnauthorizedHandler(handler: (() => void) | null) {
    this.onUnauthorized = handler;
    apiClient.setUnauthorizedHandler(handler);
  }

  // Generic API call method
  private async makeApiCall<T>(
    endpoint: string,
    options: RequestInit = {}
    ,
    config: { skipUnauthorizedHandler?: boolean } = {}
  ): Promise<ApiResponse<T>> {
    try {
      const response = await apiClient.request<T>({
        endpoint,
        method: (options.method as any) ?? 'GET',
        headers: options.headers as Record<string, string> | undefined,
        body: options.body,
        signal: options.signal ?? undefined,
        skipUnauthorizedHandler: config.skipUnauthorizedHandler,
      });

      const contentType = response.headers?.get?.('content-type') ?? '';
      const isJson = contentType.toLowerCase().includes('application/json');
      const rawBody = response.rawBody;

      if (!rawBody) {
        if (!response.ok) {
          return { success: false, status: response.status, error: `HTTP ${response.status}` };
        }
        // No body but OK (rare) — treat as success with empty payload.
        return { success: true, data: undefined as unknown as T };
      }

      const data = response.data as any;

      if (!isJson) {
        return {
          success: false,
          status: response.status,
          error: `Expected JSON but got "${contentType || 'unknown'}". First chars: ${rawBody.slice(0, 120)}`,
        };
      }

      if (data?.responsecode != "200") {
        return {
          success: false,
          status: response.status,
          error: data?.message || `HTTP ${response.status}`,
        };
      }

      if (!response.ok) {
        return {
          success: false,
          status: response.status,
          error: data?.message || `HTTP ${response.status}`,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      // AbortError is expected when we cancel in-flight requests (debounce, screen unmount, etc).
      // Don't treat it as a real API failure/noisy log.
      if ((error as any)?.name !== 'AbortError') {
        logger.error('ApiService', 'API call failed', error);
      }
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  /** GET request with JSON body utilizing native XMLHttpRequest to bypass standard fetch constraints. */
  private async makeGetWithBody<T>(
    endpoint: string,
    authToken: string,
    body: any
  ): Promise<ApiResponse<T>> {
    try {
      const baseUrl = await UrlConfigManager.getBaseUrl();
      const apiKey = await UrlConfigManager.getApiKey();
      const apiToken = await UrlConfigManager.getApiToken();

      const url = `${baseUrl}${endpoint}`;

      return new Promise((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);

        xhr.setRequestHeader('Accept', 'application/json');
        xhr.setRequestHeader('Content-Type', 'application/json');
        if (authToken) {
          xhr.setRequestHeader('Authorization', authToken);
        }
        if (apiKey) {
          xhr.setRequestHeader('Client-Api-Key', apiKey);
        }
        if (apiToken) {
          xhr.setRequestHeader('Client-Api-Token', apiToken);
        }

        xhr.onload = () => {
          try {
            const status = xhr.status;
            const responseText = xhr.responseText;
            logger.info('ApiClient', `GET with Body Response: ${endpoint} Status: ${status}`);
            if (status >= 200 && status < 300) {
              const data = JSON.parse(responseText);
              if (data?.responsecode === '200') {
                resolve({ success: true, data, status });
              } else {
                resolve({ success: false, error: data?.message || `HTTP ${status}`, status });
              }
            } else {
              resolve({ success: false, error: `HTTP ${status}`, status });
            }
          } catch (e) {
            resolve({ success: false, error: 'Failed to parse response' });
          }
        };

        xhr.onerror = () => {
          resolve({ success: false, error: 'Network error' });
        };

        xhr.send(JSON.stringify(body));
      });
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  /** Multipart POST (e.g. profile image). Do not set Content-Type — fetch sets boundary. */
  private async makeMultipartApiCall<T>(
    endpoint: string,
    formData: FormData,
    authToken: string,
  ): Promise<ApiResponse<T>> {
    try {
      const response = await apiClient.request<T>({
        endpoint,
        method: 'POST',
        headers: {
          Authorization: authToken,
        },
        body: formData,
      });

      const contentType = response.headers?.get?.('content-type') ?? '';
      const isJson = contentType.toLowerCase().includes('application/json');
      const rawBody = response.rawBody;

      if (!rawBody) {
        if (!response.ok) {
          return { success: false, status: response.status, error: `HTTP ${response.status}` };
        }
        return { success: true, data: undefined as unknown as T };
      }

      const data = response.data as any;

      if (!isJson) {
        return {
          success: false,
          status: response.status,
          error: `Expected JSON but got "${contentType || 'unknown'}". First chars: ${rawBody.slice(0, 120)}`,
        };
      }

      if (data?.responsecode != '200') {
        return {
          success: false,
          status: response.status,
          error: data?.message || `HTTP ${response.status}`,
        };
      }

      if (!response.ok) {
        return {
          success: false,
          status: response.status,
          error: data?.message || `HTTP ${response.status}`,
        };
      }

      return { success: true, data };
    } catch (error) {
      if ((error as any)?.name !== 'AbortError') {
        logger.error('ApiService', 'Multipart API call failed', error);
      }
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  // Get app version
  async getAppVersion(): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.APP_VERSION);
  }

  // Login user
  async loginUser(mobileNumber: string, password: string): Promise<ApiResponse<LoginResponse>> {
    return this.makeApiCall<LoginResponse>(API_ENDPOINTS.LOGIN, {
      method: 'POST',
      body: JSON.stringify({ mobileNumber, password }),
    });
  }

  // Check mobile number
  async checkMobileNumber(mobileNumber: string): Promise<ApiResponse<{ isRegistered: boolean; isPinSet: boolean; message: string }>> {
    return this.makeApiCall<{ isRegistered: boolean; isPinSet: boolean; message: string }>(API_ENDPOINTS.CHECK_MOBILE_NUMBER, {
      method: 'POST',
      body: JSON.stringify({ mobileNumber }),
    });
  }

  // Logout user
  async logoutUser(token: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.LOGOUT, {
      method: 'POST',
      // Keep token scheme as-is (e.g. "Basic ...") to match other calls.
      headers: { Authorization: token },
    });
  }

  async getHomePageData(token: string): Promise<ApiResponse<any>> {
    // NOTE: Flutter uses POST body with lat/lng/sessionId; this method will be replaced by homePage()
    return this.makeApiCall<any>(API_ENDPOINTS.HOME_PAGE, {
      method: 'GET',
      headers: { Authorization: token },
    });
  }

  async getHomePageDataPublic(): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.WITHOUT_HOME_PAGE,
      { method: 'GET' },
      { skipUnauthorizedHandler: true }
    );
  }

  /**
   * HOME API (Flutter equivalent)
   * Body: { lat, lng, sessionId }
   * - logged-in: /user/homepage with Authorization
   * - guest: /prodservice/homepage without Authorization (skip unauthorized handler)
   */
  async homePage(params: {
    authToken?: string | null;
    lat?: string | null;
    lng?: string | null;
    sessionId?: string | number | null; // userId or deviceId
  }): Promise<ApiResponse<any>> {
    const sessionId = params.sessionId ?? getDeviceId();
    const body = JSON.stringify({
      lat: params.lat ?? '',
      lng: params.lng ?? '',
      sessionId: String(sessionId),
    });

    const isGuest = !params.authToken;
    const endpoint = isGuest ? API_ENDPOINTS.WITHOUT_HOME_PAGE : API_ENDPOINTS.HOME_PAGE;

    return this.makeApiCall<any>(
      endpoint,
      {
        method: 'POST',
        headers: isGuest ? {} : { Authorization: params.authToken as string },
        body,
      },
      isGuest ? { skipUnauthorizedHandler: true } : {}
    );
  }

  /**
   * Save session (delivery mode/order type/slot/pickup etc)
   * Flutter: POST /user/set_user_session (guest handled separately by guest session service; backend also has clear_guest_session)
   */
  async saveUserSession(params: {
    authToken?: string | null;
    body: Record<string, any>;
  }): Promise<ApiResponse<any>> {
    const token = params.authToken;
    const isGuest =
      !token ||
      token === 'null' ||
      token === 'undefined';
    if (isGuest) {
      return this.saveGuestSession(params.body);
    }
    return this.makeApiCall<any>(API_ENDPOINTS.SET_SESSION, {
      method: 'POST',
      headers: { Authorization: token },
      body: JSON.stringify(params.body),
    });
  }

  /** Guest: Flutter hits `$WITHOUT_USER/set_guest_session` (not `/user/set_user_session`). */
  async saveGuestSession(body: Record<string, any>): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.SET_GUEST_SESSION,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      { skipUnauthorizedHandler: true }
    );
  }

  async clearSession(params: {
    authToken?: string | null;
    userId?: string | number | null;
    sessionId?: string | number | null;
  }): Promise<ApiResponse<any>> {
    const isGuest = !params.authToken;
    const endpoint = isGuest ? API_ENDPOINTS.CLEAR_GUEST_SESSION : API_ENDPOINTS.CLEAR_SESSION;
    const body = isGuest ? { sessionId: String(params.sessionId ?? getDeviceId()) } : { userId: String(params.userId ?? '') };
    return this.makeApiCall<any>(
      endpoint,
      {
        method: 'POST',
        headers: isGuest ? {} : { Authorization: params.authToken as string },
        body: JSON.stringify(body),
      },
      isGuest ? { skipUnauthorizedHandler: true } : {}
    );
  }

  async getSessionModes(params: { authToken?: string | null }): Promise<ApiResponse<any>> {
    const isGuest = !params.authToken;
    const endpoint = isGuest ? API_ENDPOINTS.GUEST_SESSION_MODE_LIST : API_ENDPOINTS.SESSION_MODE_LIST;
    return this.makeApiCall<any>(
      endpoint,
      { method: 'GET', headers: isGuest ? {} : { Authorization: params.authToken as string } },
      isGuest ? { skipUnauthorizedHandler: true } : {}
    );
  }

  async getUserSession(params: { authToken: string; userId: string | number }): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.GET_SESSION, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify({ userId: String(params.userId) }),
    });
  }

  async getMainCategories(params: {
    authToken?: string | null;
    isGuest: boolean;
  }): Promise<ApiResponse<any>> {
    const isGuest = params.isGuest || !params.authToken;
    const endpoint = isGuest ? API_ENDPOINTS.GUEST_MAIN_CATEGORY : API_ENDPOINTS.MAIN_CATEGORY;
    return this.makeApiCall<any>(
      endpoint,
      {
        method: 'GET',
        headers: isGuest ? {} : { Authorization: params.authToken as string },
      },
      isGuest ? { skipUnauthorizedHandler: true } : {}
    );
  }

  async getSubCategories(params: {
    authToken?: string | null;
    isGuest: boolean;
    productMainCategoryId: string | number;
  }): Promise<ApiResponse<any>> {
    const isGuest = params.isGuest || !params.authToken;
    const endpoint = isGuest ? API_ENDPOINTS.GUEST_SUB_CATEGORY : API_ENDPOINTS.SUB_CATEGORY;
    return this.makeApiCall<any>(
      endpoint,
      {
        method: 'POST',
        headers: isGuest ? {} : { Authorization: params.authToken as string },
        body: JSON.stringify({
          productMainCategoryId: String(params.productMainCategoryId),
        }),
      },
      isGuest ? { skipUnauthorizedHandler: true } : {}
    );
  }

  /**
   * Product list loader (chooses correct endpoint for user/guest + delivery type)
   */
  async getProductList(params: {
    authToken?: string | null;
    isGuest: boolean;
    categoryId: string | number;
    /** Saved delivery/session payload or normalized inner session */
    userSession?: Record<string, any> | null;
    deliverySlotName?: string;
    sessionId?: string | number;
    isSubscription?: boolean;
  }): Promise<ApiResponse<any>> {
    const categoryId = String(params.categoryId);
    const isGuest = params.isGuest || !params.authToken;

    const sessionFlat = normalizeStoredUserSession(params.userSession ?? null);
    const deliveryTypeRaw =
      sessionFlat?.deliveryType != null ? String(sessionFlat.deliveryType) : '';
    const orderDate =
      sessionFlat?.deliveryDate != null && String(sessionFlat.deliveryDate).length > 0
        ? String(sessionFlat.deliveryDate)
        : sessionFlat?.orderDate != null
          ? String(sessionFlat.orderDate)
          : '';
    let slotName =
      params.deliverySlotName != null && String(params.deliverySlotName).length > 0
        ? String(params.deliverySlotName)
        : '';
    if (!slotName && sessionFlat) {
      slotName = String(sessionFlat.deliverySlotName ?? sessionFlat.deliverySlot ?? '');
    }

    const kind = classifyDeliveryForProductList(deliveryTypeRaw);

    let endpoint: string;
    if (params.isSubscription && !isGuest) {
      endpoint = API_ENDPOINTS.PRODCUT_LIST_BASED_ON_CATEGORY;
    } else {
      if (kind === 'insta') {
        endpoint = isGuest
          ? API_ENDPOINTS.GUEST_PRODUCT_LIST_FOR_INSTA_ORDER
          : API_ENDPOINTS.PRODUCT_LIST_FOR_INSTA_ORDER;
      } else if (kind === 'single') {
        endpoint = isGuest
          ? API_ENDPOINTS.GUEST_PRODUCT_LIST_FOR_SINGLE
          : API_ENDPOINTS.PRODUCT_LIST_FOR_SINGLE;
      } else {
        endpoint = isGuest
          ? API_ENDPOINTS.GUEST_PRODUCT_LIST_FOR_MULTPILE
          : API_ENDPOINTS.PRODUCT_LIST_FOR_MULTPILE;
      }
    }

    const body: Record<string, any> = {
      productCategoryId: categoryId,
    };

    const sid = String(params.sessionId ?? getDeviceId());

    if (params.isSubscription && !isGuest) {
      /* Flutter: POST prodcut_list_based_on_category + auth; body is only category id */
    } else if (isGuest) {
      body.sessionId = sid;
      if (kind === 'insta' || kind === 'single') {
        body.orderType = deliveryTypeRaw;
        body.userId = sid;
        body.orderDate = orderDate;
        if (slotName) body.deliverySlotName = slotName;
      }
    } else {
      body.orderType = deliveryTypeRaw;
      body.orderDate = orderDate;
    }

    return this.makeApiCall<any>(
      endpoint,
      {
        method: 'POST',
        headers: isGuest ? {} : { Authorization: params.authToken as string },
        body: JSON.stringify(body),
      },
      isGuest ? { skipUnauthorizedHandler: true } : {}
    );
  }

  /**
   * Product search — Flutter POSTs `{ productSearch, sessionId }` with auth,
   * or without Authorization when logged out (same `/user/product_search`).
   */
  async productSearch(
    params: {
      sessionId: number | string;
      productSearch: string;
      authToken?: string | null;
      signal?: AbortSignal;
    }
  ): Promise<ApiResponse<any>> {
    const token = params.authToken;
    const isGuest =
      !token ||
      token === 'null' ||
      token === 'undefined';

    return this.makeApiCall<any>(API_ENDPOINTS.PRODUCT_SEARCH, {
      method: 'POST',
      headers: isGuest ? {} : { Authorization: token as string },
      body: JSON.stringify({
        sessionId: params.sessionId,
        productSearch: params.productSearch,
      }),
      signal: params.signal,
    },
      isGuest ? { skipUnauthorizedHandler: true } : {});
  }

  /**
   * Delivery slots for scheduled/multi product buy flow.
   * Flutter equivalent: POST /user/delivery_slot or /without_user/delivery_slot
   */
  async getDeliverySlots(params: {
    authToken?: string | null;
    isGuest: boolean;
    deliveryDate: string;
    productId: string | number;
    sessionId?: string | number;
    isSubscription?: boolean;
  }): Promise<ApiResponse<any>> {
    const isGuest = params.isGuest || !params.authToken;
    const endpoint = isGuest
      ? API_ENDPOINTS.GUEST_DELIVERY_SLOT
      : params.isSubscription
        ? API_ENDPOINTS.SUB_PREPAID_SLOT_AND_MAX_DAYS
        : API_ENDPOINTS.SUB_DELIVERY_SLOT;
    const body = {
      deliveryDate: params.deliveryDate,
      productId: String(params.productId),
      sessionId: String(params.sessionId ?? getDeviceId()),
    };

    logger.debug('ApiService', 'Delivery slot API request', {
      endpoint,
      isGuest,
      isSubscription: params.isSubscription,
      body,
    });

    return this.makeApiCall<any>(
      endpoint,
      {
        method: 'POST',
        headers: isGuest ? {} : { Authorization: params.authToken as string },
        body: JSON.stringify(body),
      },
      isGuest ? { skipUnauthorizedHandler: true } : {},
    );
  }

  /**
   * Add to cart (Flutter equivalent)
   * - Tap "Buy" only selects items locally.
   * - This is called when user presses "ADD TO CART".
   */
  async addToCart(params: {
    authToken?: string | null;
    isGuest: boolean;
    /** Stored delivery/session payload or normalized inner session */
    userSession?: Record<string, any> | null;
    products: Array<{
      productId: string | number;
      productVariationId?: string | number | null;
      quantity: string | number;
      scheduleDeliveryDays?: string[];
      deliverySlots?: string[];
      deliverySlotsWithDates?: Array<{ date: string; slotName: string }>;
      productVariationIdArray?: any[];
    }>;
  }): Promise<ApiResponse<any>> {
    const isGuest = params.isGuest || !params.authToken;
    const token = params.authToken;
    const sessionFlat = normalizeStoredUserSession(params.userSession ?? null);
    const deliveryTypeRaw =
      sessionFlat?.deliveryType != null ? String(sessionFlat.deliveryType) : '';
    const kind = classifyDeliveryForProductList(deliveryTypeRaw);

    const endpoint = isGuest
      ? kind === 'insta'
        ? API_ENDPOINTS.GUEST_ADD_TO_CART_INSTA
        : kind === 'single'
          ? API_ENDPOINTS.GUEST_ADD_TO_CART_SINGLE
          : API_ENDPOINTS.GUEST_ADD_TO_CART_MULTI
      : kind === 'insta'
        ? API_ENDPOINTS.ADD_TO_CART_INSTA
        : kind === 'single'
          ? API_ENDPOINTS.ADD_TO_CART_SINGLE
          : API_ENDPOINTS.ADD_TO_CART_MULTI;

    const sessionId = String(
      sessionFlat?.sessionId ??
      sessionFlat?.usersID ??
      sessionFlat?.userId ??
      (await getPrefSessionId()) ??
      getDeviceId(),
    );
    const pickupId =
      sessionFlat?.deliveryMode && String(sessionFlat.deliveryMode).toLowerCase().includes('pickup')
        ? String(sessionFlat.pickShopId ?? sessionFlat.pickupId ?? '0')
        : '0';

    const deliveryDate = String(sessionFlat?.deliveryDate ?? sessionFlat?.orderDate ?? '').trim();
    const deliverySlot = String(sessionFlat?.deliverySlot ?? sessionFlat?.deliverySlotName ?? '').trim();

    const body: Record<string, any> = {
      pickupId,
      sessionId,
      products: params.products.map((p) => ({
        productId: String(p.productId),
        productVariationId: String(p.productVariationId ?? '0'),
        quantity: String(p.quantity),
        productVariationIdArray: Array.isArray(p.productVariationIdArray) ? p.productVariationIdArray : [],
        ...(p.scheduleDeliveryDays ? { scheduleDeliveryDays: p.scheduleDeliveryDays } : {}),
        ...(p.deliverySlots ? { deliverySlots: p.deliverySlots } : {}),
        ...(p.deliverySlotsWithDates ? { deliverySlotsWithDates: p.deliverySlotsWithDates } : {}),
      })),
    };

    // Some backend variants expect the payload key to be `product` instead of `products`.
    body.product = body.products;

    if (kind === 'insta') {
      body.orderType = '';
    } else if (kind === 'single') {
      if (deliveryDate) body.orderType = deliveryDate;
      if (deliverySlot) body.deliverySlots = deliverySlot;
      // Flutter also includes scheduleDeliveryDays per item for single.
      body.products = body.products.map((p: any) => ({
        ...p,
        scheduleDeliveryDays: p.scheduleDeliveryDays ?? (deliveryDate ? [deliveryDate] : []),
      }));
      body.product = body.products;
    } else {
      // schedule/multi
      body.products = body.products.map((p: any) => {
        const days = p.scheduleDeliveryDays ?? (deliveryDate ? [deliveryDate] : []);
        const slots = p.deliverySlots ?? (deliverySlot ? [deliverySlot] : []);
        const slotsWithDates =
          p.deliverySlotsWithDates ??
          (deliveryDate && deliverySlot ? [{ date: deliveryDate, slotName: deliverySlot }] : []);
        return {
          ...p,
          scheduleDeliveryDays: days,
          deliverySlots: slots,
          deliverySlotsWithDates: slotsWithDates,
        };
      });
    }

    return this.makeApiCall<any>(
      endpoint,
      {
        method: 'POST',
        headers: isGuest ? {} : { Authorization: token as string },
        body: JSON.stringify(body),
      },
      isGuest ? { skipUnauthorizedHandler: true } : {}
    );
  }

  async addToFavorites(params: {
    authToken: string;
    mode: boolean;
    productId: string;
    productName: string;
  }): Promise<ApiResponse<any>> {
    const { authToken, mode, productId, productName } = params;
    return this.makeApiCall<any>(API_ENDPOINTS.WISHLIST_SAVE_DELETE, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({
        mode,
        quantity: '0',
        productId,
        productName,
      }),
    });
  }

  async getFavorites(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.WISHLIST, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  // --- Profile (Flutter ProfilePage parity) ---

  async getUserProfile(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.USER_PROFILE, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  async uploadProfileImage(authToken: string, file: { uri: string; name?: string; type?: string }): Promise<ApiResponse<any>> {
    const form = new FormData();
    form.append('profileImage', {
      uri: file.uri,
      name: file.name || 'profile.jpg',
      type: file.type || 'image/jpeg',
    } as any);
    return this.makeMultipartApiCall<any>(API_ENDPOINTS.PROFILE_IMAGE_UPDATE, form, authToken);
  }

  async profileChangeName(authToken: string, userName: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.PROFILE_CHANGE_NAME, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ userName }),
    });
  }

  async userNewEmailOtp(authToken: string, emailId: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.EMAIL_CHANGE, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ emailId }),
    });
  }

  async userChangeEmail(authToken: string, emailId: string, otp: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.USER_CHANGE_EMAIL, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ emailId, otp }),
    });
  }

  async userMobileNumberChangeOtp(
    authToken: string,
    body: { mobileNewNumber: string; mobileOldNumber: string; hash: string },
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.USER_MOBILE_NUMBER_CHANGE_OTP, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify(body),
    });
  }

  async userChangeMobileNumber(
    authToken: string,
    body: { mobileNewNumber: string; mobileOldNumber: string; otp: string },
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.USER_CHANGE_MOBILE_NUMBER, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify(body),
    });
  }

  async profileChangePin(
    authToken: string,
    body: { oldPin: string; newPin: string; matchPin: string },
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.PROFILE_CHANGE_PIN, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify(body),
    });
  }

  async profileChangeAddress(authToken: string, body: Record<string, string | number>): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.PROFILE_CHANGE_ADDRESS, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify(body),
    });
  }

  async getUserLocations(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.USER_LOCATION, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  async getDeliveryAddressList(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.DELIVERY_ADDRESS_LIST, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  async getPincodeNames(authToken: string, locationId: string | number): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.PINCODE_LIST, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ locationId: String(locationId) }),
    });
  }

  async getUserAreas(
    authToken: string,
    locationId: string | number,
    pincodeId: string | number,
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.USER_AREA_LIST, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({
        locationId: String(locationId),
        pincodeId: String(pincodeId),
      }),
    });
  }

  async getApartmentActiveList(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.APARTMENT_LIST, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  // --- Wallet APIs ---

  async getWalletHistory(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.WALLET_HISTORY, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  async getMyCashHistory(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.MY_CASH_HISTORY, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  async getRewardHistory(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.REWARD_HISTORY, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  async proceedAddMoney(authToken: string, body: { walletAddAmount: string; walletNote: string }): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.PROCEED_ADD_MONEY, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify(body),
    });
  }

  async proceedPhonePe(authToken: string, body: { walletAddAmount: string; walletNote: string }): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.PROCEED_PHONE_PE, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify(body),
    });
  }

  async proceedPayOnline(authToken: string, body: { walletAddAmount: string; walletNote: string; paymentGatewayId: string }): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.WALLET_PAY_ONLINE, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify(body),
    });
  }

  async walletPaymentSuccess(authToken: string, body: { orderId: string; paymentId: string; signature: string }): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.WALLET_PAYMENT_SUCCESS, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify(body),
    });
  }

  async walletPaymentFail(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.WALLET_PAYMENT_FAIL, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({}),
    });
  }

  async convertRewardPoints(authToken: string, rewardPoints: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.CONVERT_REWARD_TO_WALLET, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ rewardPoints }),
    });
  }

  // --- Orders & Payments History APIs ---

  async getSubscriptionHistoryList(authToken: string, page: string = '0', limit: string = '20'): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.MY_ORDERS_SUBSCRIPTION_LIST, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ page, limit }),
    });
  }

  async getProductHistoryList(authToken: string, page: string = '0', limit: string = '20'): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.MY_ORDERS_PRODUCT_HISTORY, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ page, limit }),
    });
  }

  async getWalletHistoryList(authToken: string, page: string = '0', limit: string = '20'): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.MY_ORDERS_WALLET_HISTORY, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ page, limit }),
    });
  }

  async getInvoicePdfUrl(authToken: string, invoiceType: string, paymentId: string): Promise<ApiResponse<any>> {
    // invoiceType is subscription_invoice_pdf, product_invoice_pdf, or wallet_invoice_pdf
    const endpoint = `${API_ENDPOINTS.USER}/${invoiceType}`;
    return this.makeApiCall<any>(endpoint, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ paymentId: String(paymentId) }),
    });
  }

  async getSubscriptionPaymentDetails(authToken: string, paymentId: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.SUBSCRIPTION_DETAILS_PAYMENT_LIST, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ paymentId: String(paymentId) }),
    });
  }

  async getProductPaymentDetails(authToken: string, paymentId: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.MY_ORDERS_PRODUCT_DETAILS, {
      method: 'POST',
      headers: { Authorization: authToken },
      body: JSON.stringify({ paymentId: String(paymentId) }),
    });
  }

  /** Flutter: GET /user/delete_account_validation */
  async deleteAccountValidation(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.DELETE_ACCOUNT_VALIDATION, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  /** Flutter: GET /user/delete_account */
  async deleteAccount(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(API_ENDPOINTS.DELETE_ACCOUNT, {
      method: 'GET',
      headers: { Authorization: authToken },
    });
  }

  // --- Recipe Video Module APIs ---

  /** GET /user/productrecipe/category/active/list */
  async getRecipeCategories(
    authToken: string,
    options?: { signal?: AbortSignal },
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.MAIN_CATEGORY_VIDEO_BLOG,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
        signal: options?.signal,
      },
      { skipUnauthorizedHandler: true },
    );
  }

  /** POST /user/productrecipe_based_on_category { productRecipeCatId } */
  async getRecipesByCategory(
    authToken: string,
    body: { productRecipeCatId: string },
    options?: { signal?: AbortSignal },
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.PRODUCT_RECIPE_BASED_ON_CATEGORY,
      {
        method: 'POST',
        headers: authToken ? { Authorization: authToken } : {},
        body: JSON.stringify(body),
        signal: options?.signal,
      },
      { skipUnauthorizedHandler: true },
    );
  }

  /** POST /user/productrecipe_viewcount_update { productRecipeId } (best effort) */
  async updateRecipeViewCount(
    authToken: string,
    body: { productRecipeId: string },
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.PRODUCT_RECIPE_VIEW_COUNT_UPDATE,
      {
        method: 'POST',
        headers: authToken ? { Authorization: authToken } : {},
        body: JSON.stringify(body),
      },
      { skipUnauthorizedHandler: true },
    );
  }

  /** GET /user/complaints/maincategory/active/list */
  async getComplaintsCategories(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.COMPLAINTS_MAIN_CATEGORY,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/complaints_count */
  async getComplaintsCount(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.COMPLAINTS_COUNT,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** POST /user/complaints_based_on_category */
  async getComplaintsBasedOnCategory(authToken: string, complaintsCategoryId: string | number): Promise<ApiResponse<any>> {
    const endpoint = `${API_ENDPOINTS.COMPLAINTS_BASED_ON_CATEGORY}?complaintsCategoryId=${complaintsCategoryId}`;
    return this.makeApiCall<any>(
      endpoint,
      {
        method: 'POST',
        headers: authToken ? { Authorization: authToken } : {},
        body: JSON.stringify({}),
      }
    );
  }

  /** GET /user/subscription_delivery_history */
  async getSubscriptionDeliveryHistory(authToken: string): Promise<ApiResponse<any>> {
    const url = `${API_ENDPOINTS.HISTORY_SUBSCRIPTION_DELIVERY}?_t=${Date.now()}`;
    return this.makeApiCall<any>(
      url,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/product_delivery_history_list */
  async getProductDeliveryHistory(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.HISTORY_PRODUCT_RESCHEDULE,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/product_delivery_list */
  async getProductDeliveryList(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.HISTORY_PRODUCT_LIST,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/product_undelivered_actions */
  async rescheduleProductOrder(
    authToken: string,
    deliveryId: string,
    quantity: string,
    rescheduleDate: string,
    reason: string
  ): Promise<ApiResponse<any>> {
    // 1. Try GET with query parameters
    const params = `deliveryId=${deliveryId}&quantity=${quantity}&rescheduleDate=${rescheduleDate}&reason=${encodeURIComponent(reason)}`;
    const url = `${API_ENDPOINTS.HISTORY_PRODUCTS}?${params}`;
    const res = await this.makeApiCall<any>(
      url,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
    if (res.success) return res;

    // 2. Fallback: Try POST with body
    const fallbackRes = await this.makeApiCall<any>(
      API_ENDPOINTS.HISTORY_PRODUCTS,
      {
        method: 'POST',
        headers: authToken ? { Authorization: authToken, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, deliveryId, quantity, rescheduleDate }),
      }
    );
    if (fallbackRes.success) return fallbackRes;

    // 3. Last resort: GET with body (XMLHttpRequest)
    return this.makeGetWithBody<any>(
      API_ENDPOINTS.HISTORY_PRODUCTS,
      authToken,
      {
        reason,
        deliveryId,
        quantity,
        rescheduleDate,
      }
    );
  }

  /** GET /user/product_delivery_cancel */
  async cancelProductOrder(
    authToken: string,
    deliveryId: string
  ): Promise<ApiResponse<any>> {
    // 1. Try GET with query parameters
    const url = `${API_ENDPOINTS.HISTORY_PRODUCT_ORDER_CANCEL}?deliveryId=${deliveryId}`;
    const res = await this.makeApiCall<any>(
      url,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
    if (res.success) return res;

    // 2. Fallback: Try POST with body
    const fallbackRes = await this.makeApiCall<any>(
      API_ENDPOINTS.HISTORY_PRODUCT_ORDER_CANCEL,
      {
        method: 'POST',
        headers: authToken ? { Authorization: authToken, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deliveryId }),
      }
    );
    if (fallbackRes.success) return fallbackRes;

    // 3. Last resort: GET with body (XMLHttpRequest)
    return this.makeGetWithBody<any>(
      API_ENDPOINTS.HISTORY_PRODUCT_ORDER_CANCEL,
      authToken,
      {
        deliveryId,
      }
    );
  }

  /** GET /user/product_pickup_list */
  async getProductPickupHistory(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.HISTORY_PRODUCT_PICKUP,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/product_cancelled_delivery_history */
  async getProductCancelledHistory(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.HISTORY_PRODUCT_CANCEL,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/bonusproduct_delivery_history */
  async getProductBonusHistory(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.HISTORY_PRODUCT_BONUS,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/subscription_billing_month_list */
  async getSubscriptionBillingMonthList(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.SUBSCRIPTION_BILLING_MONTH_LIST,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/subscription/unpaid_subscription_bills */
  async getUnpaidSubscriptionBills(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.PAYMENT_UNPAID,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** POST /user/subscription_billing_month */
  async getSubscriptionBillingMonthDetails(authToken: string, month: number, year: number): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.SUBSCRIPTION_MY_BILLING_MONTH_DETAILS,
      {
        method: 'POST',
        headers: authToken ? { Authorization: authToken } : {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ month, year }),
      }
    );
  }

  /** POST /user/subscription/postpaid/postpaid_delete */
  async deletePostpaidSubscription(authToken: string, subscriptionId: number | string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.DELETE_POSTPAID_SUBSCRIPTION,
      {
        method: 'POST',
        headers: authToken ? { Authorization: authToken } : {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ subscriptionId }),
      }
    );
  }

  /** GET /user/subscription_list_edit */
  async getSubscriptionListEdit(authToken: string): Promise<ApiResponse<any>> {
    const url = `${API_ENDPOINTS.MY_SUBSCRIPTION_LIST}?_t=${Date.now()}`;
    return this.makeApiCall<any>(
      url,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }

  /** GET /user/subscription/delivery_list_edit */
  async getSubscriptionDeliveryListEdit(authToken: string, subscriptionId: number | string): Promise<ApiResponse<any>> {
    // 1. Try GET with query parameters (safe from OkHttp body stripping on Android)
    const url = `${API_ENDPOINTS.MY_SUBSCRIPTION_DELIVERY_LIST}?subscriptionId=${subscriptionId}&_t=${Date.now()}`;
    const res = await this.makeApiCall<any>(
      url,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
    if (res.success) return res;

    // 2. Fallback: Try POST with body
    const fallbackRes = await this.makeApiCall<any>(
      API_ENDPOINTS.MY_SUBSCRIPTION_DELIVERY_LIST,
      {
        method: 'POST',
        headers: authToken ? { Authorization: authToken, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriptionId: String(subscriptionId) }),
      }
    );
    if (fallbackRes.success) return fallbackRes;

    // 3. Last resort: GET with body (XMLHttpRequest)
    return this.makeGetWithBody<any>(
      API_ENDPOINTS.MY_SUBSCRIPTION_DELIVERY_LIST,
      authToken,
      { subscriptionId: String(subscriptionId) }
    );
  }

  /** POST /user/subscription/prepaid/edit_subscription */
  async updatePrepaidSubscription(
    authToken: string,
    subscriptionId: string | number,
    subscriptionUpdateDates: string[],
    quantity: (string | number)[],
    deliverySlotList: string[]
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.UPDATE_PREPAID_SUBSCRIPTION,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: authToken } : {}),
        },
        body: JSON.stringify({
          subscriptionId: String(subscriptionId),
          subscriptionUpdateDates,
          quantity: quantity.map(q => String(q)),
          deliverySlotList,
        }),
      }
    );
  }

  /** POST /user/subscription/postpaid/edit_subscription */
  async updatePostpaidSubscription(
    authToken: string,
    subscriptionId: string | number,
    subscriptionUpdateDates: string[],
    quantity: (string | number)[],
    deliverySlotList: string[]
  ): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.UPDATE_POSTPAID_SUBSCRIPTION,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: authToken } : {}),
        },
        body: JSON.stringify({
          subscriptionId: String(subscriptionId),
          subscriptionUpdateDates,
          quantity: quantity.map(q => String(q)),
          deliverySlotList,
        }),
      }
    );
  }

  /** GET /user/mywallet */
  async getWalletBalance(authToken: string): Promise<ApiResponse<any>> {
    return this.makeApiCall<any>(
      API_ENDPOINTS.WALLET_BALANCE,
      {
        method: 'GET',
        headers: authToken ? { Authorization: authToken } : {},
      }
    );
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;
