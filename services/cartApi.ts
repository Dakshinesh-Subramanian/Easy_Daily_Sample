import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { apiClient } from '../src/services/api';
import { logger } from '../src/services/logger';
import { getDeviceId } from '../utils/sessionStorage';

export type CartKind = 'single' | 'multi' | 'insta';

export type CartApiResponse<T = any> = {
  success: boolean;
  data?: T;
  error?: string;
  status?: number;
};

type CallParams = {
  authToken?: string | null;
  isGuest: boolean;
};

function kindFromText(value?: string | null): CartKind {
  const text = String(value ?? '').toLowerCase();
  if (text.includes('insta')) return 'insta';
  if (text.includes('single')) return 'single';
  return 'multi';
}

function sessionIdFor(isGuest: boolean, sessionId?: string | number | null): string {
  if (isGuest) return String(sessionId ?? getDeviceId());
  return String(sessionId ?? '');
}

async function callApi<T>(
  endpoint: string,
  options: RequestInit,
  isGuest: boolean,
): Promise<CartApiResponse<T>> {
  try {
    const response = await apiClient.request<T>({
      endpoint,
      method: (options.method as any) ?? 'GET',
      headers: {
        ...(isGuest ? { Authorization: 'null' } : {}),
        ...(options.headers as Record<string, string> | undefined),
      },
      body: options.body,
      signal: options.signal ?? undefined,
      skipUnauthorizedHandler: isGuest,
    });
    const data = response.data as any;
    if (!response.ok || data?.responsecode !== '200') {
      logger.error('CartApi', 'Request failed', {
        endpoint,
        status: response.status,
        responsecode: data?.responsecode,
        message: data?.message,
      });
      return { success: false, status: response.status, data, error: data?.message || `HTTP ${response.status}` };
    }
    return { success: true, data };
  } catch (e) {
    logger.error('CartApi', 'Request exception', e);
    return { success: false, error: e instanceof Error ? e.message : 'Network error' };
  }
}

function listEndpoint(kind: CartKind, isGuest: boolean): string {
  if (kind === 'single') return isGuest ? API_ENDPOINTS.GUEST_SINGLE_CART_PAGE : API_ENDPOINTS.SINGLE_CART_PAGE;
  if (kind === 'insta') return isGuest ? API_ENDPOINTS.GUEST_INSTA_CART_PAGE : API_ENDPOINTS.INSTA_CART_PAGE;
  return isGuest ? API_ENDPOINTS.GUEST_MULTI_CART_PAGE : API_ENDPOINTS.MULTI_CART_PAGE;
}

function clearEndpoint(kind: CartKind, isGuest: boolean): string {
  if (kind === 'single') return isGuest ? API_ENDPOINTS.GUEST_SINGLE_CART_PRODUCTS_CLEAR : API_ENDPOINTS.SINGLE_CART_PRODUCTS_CLEAR;
  if (kind === 'insta') return isGuest ? API_ENDPOINTS.GUEST_INSTA_CART_PRODUCTS_CLEAR : API_ENDPOINTS.INSTA_CART_PRODUCTS_CLEAR;
  return isGuest ? API_ENDPOINTS.GUEST_MULTI_CART_PRODUCTS_CLEAR : API_ENDPOINTS.MULTI_CART_PRODUCTS_CLEAR;
}

function couponApplyEndpoint(kind: CartKind): string {
  if (kind === 'single') return API_ENDPOINTS.SINGLE_PRODUCT_COUPON_VALIDATION;
  if (kind === 'insta') return API_ENDPOINTS.INSTA_PRODUCT_COUPON_VALIDATION;
  return API_ENDPOINTS.PRODUCT_COUPON_VALIDATION;
}

function couponRemoveEndpoint(kind: CartKind): string {
  if (kind === 'single') return API_ENDPOINTS.SINGLE_PRODUCT_COUPON_REMOVE;
  if (kind === 'insta') return API_ENDPOINTS.INSTA_PRODUCT_COUPON_REMOVE;
  return API_ENDPOINTS.PRODUCT_COUPON_REMOVE;
}

function previewEndpoint(kind: CartKind, isGuest: boolean): string {
  if (kind === 'single') return isGuest ? API_ENDPOINTS.GUEST_SINGLE_PRODUCT_PAYMENT_PREVIEW : API_ENDPOINTS.SINGLE_PRODUCT_PAYMENT_PREVIEW;
  if (kind === 'insta') return isGuest ? API_ENDPOINTS.GUEST_INSTA_PRODUCT_PAYMENT_PREVIEW : API_ENDPOINTS.INSTA_PRODUCT_PAYMENT_PREVIEW;
  return isGuest ? API_ENDPOINTS.GUEST_PRODUCT_PAYMENT_PREVIEW : API_ENDPOINTS.PRODUCT_PAYMENT_PREVIEW;
}

function codEndpoint(kind: CartKind, isGuest: boolean): string {
  if (kind === 'single') return isGuest ? API_ENDPOINTS.GUEST_SINGLE_PRODUCT_PAY_BY_COD : API_ENDPOINTS.PRODUCT_SINGLE_PAY_BY_COD;
  if (kind === 'insta') return isGuest ? API_ENDPOINTS.GUEST_INSTA_PRODUCT_PAY_BY_COD : API_ENDPOINTS.PRODUCT_INSTA_PAY_BY_COD;
  return isGuest ? API_ENDPOINTS.GUEST_PRODUCT_PAY_BY_COD : API_ENDPOINTS.PRODUCT_PAY_BY_COD;
}

function walletEndpoint(kind: CartKind, isGuest: boolean): string {
  if (kind === 'single') return isGuest ? API_ENDPOINTS.GUEST_SINGLE_PRODUCT_PAY_BY_WALLET : API_ENDPOINTS.PRODUCT_SINGLE_PAY_BY_WALLET;
  if (kind === 'insta') return isGuest ? API_ENDPOINTS.GUEST_INSTA_PRODUCT_PAY_BY_WALLET : API_ENDPOINTS.PRODUCT_INSTA_PAY_BY_WALLET;
  return isGuest ? API_ENDPOINTS.GUEST_PRODUCT_PAY_BY_WALLET : API_ENDPOINTS.PRODUCT_PAY_BY_WALLET;
}

function proceedEndpoint(kind: CartKind, isGuest: boolean): string {
  if (kind === 'single') return isGuest ? API_ENDPOINTS.GUEST_SINGLE_PRODUCT_PROCEED_PAYMENT : API_ENDPOINTS.SINGLE_PRODUCT_PROCEED_PAYMENT;
  if (kind === 'insta') return isGuest ? API_ENDPOINTS.GUEST_INSTA_PRODUCT_PROCEED_PAYMENT : API_ENDPOINTS.INSTA_PRODUCT_PROCEED_PAYMENT;
  return isGuest ? API_ENDPOINTS.GUEST_PRODUCT_PROCEED_PAYMENT : API_ENDPOINTS.PRODUCT_PROCEED_PAYMENT;
}

function phonePeEndpoint(kind: CartKind, isGuest: boolean): string {
  if (kind === 'single') return isGuest ? API_ENDPOINTS.GUEST_SINGLE_PRODUCT_PHONEPE_PROCEED_PAYMENT : API_ENDPOINTS.SINGLE_PRODUCT_PHONEPE_PROCEED_PAYMENT;
  if (kind === 'insta') return isGuest ? API_ENDPOINTS.GUEST_INSTA_PRODUCT_PHONEPE_PROCEED_PAYMENT : API_ENDPOINTS.INSTA_PRODUCT_PHONEPE_PROCEED_PAYMENT;
  return isGuest ? API_ENDPOINTS.GUEST_PRODUCT_PHONEPE_PROCEED_PAYMENT : API_ENDPOINTS.PRODUCT_PHONEPE_PROCEED_PAYMENT;
}

function onlineEndpoint(kind: CartKind, isGuest: boolean): string {
  if (kind === 'single') return isGuest ? API_ENDPOINTS.GUEST_SINGLE_PRODUCT_PAY_BY_ONLINE : API_ENDPOINTS.SINGLE_PRODUCT_PAY_BY_ONLINE;
  if (kind === 'insta') return isGuest ? API_ENDPOINTS.GUEST_INSTA_PRODUCT_PAY_BY_ONLINE : API_ENDPOINTS.INSTA_PRODUCT_PAY_BY_ONLINE;
  return isGuest ? API_ENDPOINTS.GUEST_PRODUCT_PAY_BY_ONLINE : API_ENDPOINTS.PRODUCT_PAY_BY_ONLINE;
}

export const cartApi = {
  kindFromText,

  getSegments(params: CallParams) {
    const endpoint = params.isGuest ? API_ENDPOINTS.GUEST_CART_TYPE : API_ENDPOINTS.CART_TYPE;
    logger.debug('CartApi', 'Loading cart segments', { endpoint, isGuest: params.isGuest });
    return callApi(endpoint, {
      method: 'GET',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
    }, params.isGuest);
  },

  getCartItems(params: CallParams & { kind: CartKind; sessionId?: string | number | null }) {
    const endpoint = listEndpoint(params.kind, params.isGuest);
    const body = { sessionId: sessionIdFor(params.isGuest, params.sessionId) };
    logger.debug('CartApi', 'Loading cart items', { endpoint, kind: params.kind, isGuest: params.isGuest, body });
    return callApi(endpoint, {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(body),
    }, params.isGuest);
  },

  deleteItem(params: CallParams & { cartItemId: string | number; sessionId?: string | number | null }) {
    const endpoint = params.isGuest ? API_ENDPOINTS.GUEST_CART_DELETE : API_ENDPOINTS.CART_DELETE;
    return callApi(endpoint, {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify({ cartItemId: String(params.cartItemId), sessionId: sessionIdFor(params.isGuest, params.sessionId) }),
    }, params.isGuest);
  },

  clearCart(params: CallParams & { kind: CartKind; sessionId?: string | number | null }) {
    return callApi(clearEndpoint(params.kind, params.isGuest), {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify({ sessionId: sessionIdFor(params.isGuest, params.sessionId) }),
    }, params.isGuest);
  },

  getCoupons(params: CallParams) {
    const endpoint = params.isGuest ? API_ENDPOINTS.GUEST_COUPON_ACTIVE_LIST : API_ENDPOINTS.COUPON_ACTIVE_LIST;
    return callApi(endpoint, {
      method: 'GET',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
    }, params.isGuest);
  },

  applyCoupon(params: CallParams & { kind: CartKind; couponCode: string; sessionId?: string | number | null }) {
    return callApi(couponApplyEndpoint(params.kind), {
      method: 'POST',
      headers: { Authorization: params.authToken ?? '' },
      body: JSON.stringify({ couponCode: params.couponCode, sessionId: sessionIdFor(false, params.sessionId) }),
    }, false);
  },

  removeCoupon(params: CallParams & { kind: CartKind; sessionId?: string | number | null }) {
    return callApi(couponRemoveEndpoint(params.kind), {
      method: 'POST',
      headers: { Authorization: params.authToken ?? '' },
      body: JSON.stringify({ sessionId: sessionIdFor(false, params.sessionId) }),
    }, false);
  },

  setLocationSession(params: CallParams & { locationId: string | number }) {
    return callApi(API_ENDPOINTS.SET_LOCATION_SESSION, {
      method: 'POST',
      headers: { Authorization: params.authToken ?? '' },
      body: JSON.stringify({ locationId: String(params.locationId) }),
    }, false);
  },

  previewOrder(params: CallParams & { kind: CartKind; body: Record<string, any> }) {
    return callApi(previewEndpoint(params.kind, params.isGuest), {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body),
    }, params.isGuest);
  },

  payByCod(params: CallParams & { kind: CartKind; body: Record<string, any> }) {
    return callApi(codEndpoint(params.kind, params.isGuest), {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body),
    }, params.isGuest);
  },

  payByWallet(params: CallParams & { kind: CartKind; body: Record<string, any> }) {
    return callApi(walletEndpoint(params.kind, params.isGuest), {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body),
    }, params.isGuest);
  },

  proceedOnline(params: CallParams & { kind: CartKind; body: Record<string, any> }) {
    return callApi(proceedEndpoint(params.kind, params.isGuest), {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body),
    }, params.isGuest);
  },

  payByPhonePe(params: CallParams & { kind: CartKind; body: Record<string, any> }) {
    return callApi(phonePeEndpoint(params.kind, params.isGuest), {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body),
    }, params.isGuest);
  },

  payByGateway(params: CallParams & { kind: CartKind; body: Record<string, any> }) {
    return callApi(onlineEndpoint(params.kind, params.isGuest), {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body),
    }, params.isGuest);
  },

  paymentSuccess(params: CallParams & { body: Record<string, any> }) {
    return callApi(API_ENDPOINTS.PRODUCT_MOBILE_PAYMENT_SUCCESS, {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body),
    }, params.isGuest);
  },

  paymentFail(params: CallParams & { body?: Record<string, any> }) {
    return callApi(API_ENDPOINTS.PRODUCT_MOBILE_PAYMENT_FAIL, {
      method: 'POST',
      headers: params.isGuest ? {} : { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body ?? {}),
    }, params.isGuest);
  },

  updateUserSession(params: CallParams & { body: Record<string, any> }) {
    return callApi(API_ENDPOINTS.SET_SESSION, {
      method: 'POST',
      headers: { Authorization: params.authToken ?? '' },
      body: JSON.stringify(params.body),
    }, false);
  },
};

export default cartApi;
