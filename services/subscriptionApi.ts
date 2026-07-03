import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { apiClient } from '../src/services/api';

export interface SubscriptionApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

async function callApi(endpoint: string, options: RequestInit): Promise<SubscriptionApiResponse> {
  try {
    const response = await apiClient.request({
      endpoint,
      method: (options.method as any) ?? 'GET',
      headers: options.headers as Record<string, string> | undefined,
      body: options.body,
      signal: options.signal ?? undefined,
    });

    const data = response.data as any;

    // Accept any 2xx responsecode as success (some endpoints return '201', '202', etc.)
    const code = String(data?.responsecode ?? '');
    if (code && !code.startsWith('2')) {
      return { success: false, error: data?.message || 'API Error' };
    }

    return { success: true, data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Network Error' };
  }
}

export const subscriptionApi = {
  getInitialData(params: { productId: string; authToken: string }) {
    return callApi(API_ENDPOINTS.SUB_MODE_DELIVERY_SLOT, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify({ productId: params.productId }),
    });
  },

  getActiveCoupons(params: { authToken: string }) {
    const endpoint = '/user/coupon/active/list';
    return callApi(endpoint, {
      method: 'GET',
      headers: { Authorization: params.authToken },
    });
  },

  getSlotAndMaxDays(params: { productId: string; mode: string; type: string; authToken: string }) {
    return callApi(API_ENDPOINTS.SUB_PREPAID_SLOT_AND_MAX_DAYS, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify({
        productId: params.productId,
        subscriptionMode: params.mode,
        subscriptionType: params.type,
      }),
    });
  },

  getDeliverySlots(params: { productId: string; deliveryDate: string; authToken: string }) {
    return callApi(API_ENDPOINTS.SUB_DELIVERY_SLOT, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify({
        productId: params.productId,
        deliveryDate: params.deliveryDate,
      }),
    });
  },

  getPrepaidPreview(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.SUB_PREPAID_PREIVEW, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  getPostpaidPreview(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.SUB_POSTPAID_PREIVEW, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  getWalletPreview(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.PREPAID_CURRENT_MONTH_SUBSCRIPTION_FOR_WALLET_PREVIEW, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  startSubscription(params: { body: Record<string, any>; authToken: string }) {
    const endpoint = '/user/subscription/prepaid/add_current_month_subscription_mode_with_slot';
    return callApi(endpoint, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  validateCoupon(params: { body: Record<string, any>; authToken: string }) {
    const endpoint = '/user/subscription/prepaid/coupon_validation';
    return callApi(endpoint, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  /** Step 7b — Get Razorpay order for subscription payment */
  getSubscriptionRazorpayOrder(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.SUBSCRIPTION_MOBILE_PAYMENT_SUCCESS.replace('subscription_mobile_payment_success', 'subscription/prepaid/subscription_payment'), {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  /** POST /user/subscription_mobile_payment_success */
  subscriptionPaymentSuccess(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.SUBSCRIPTION_MOBILE_PAYMENT_SUCCESS, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  /** POST /user/subscription_mobile_payment_fail */
  subscriptionPaymentFail(params: { authToken: string }) {
    return callApi(API_ENDPOINTS.SUBSCRIPTION_MOBILE_PAYMENT_FAIL, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify({}),
    });
  },

  /** Wallet/Postpaid: POST /user/subscription/wallet/add_current_month_subscription_mode */
  bookUsingWallet(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.PREPAID_CURRENT_MONTH_SUBSCRIPTION_WITH_SLOT_WALLET, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  /** Postpaid: POST /user/subscription/postpaid/add_current_month_subscription_mode */
  bookPostpaid(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.ADD_POST_SUBSCRIPTION, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  /** Pay by wallet after payment details: POST /user/subscription/prepaid/add_by_wallet */
  payByWallet(params: { body: Record<string, any>; authToken: string }) {
    return callApi('/user/subscription/prepaid/add_by_wallet', {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  // Menu Subscription APIs
  getCustomizeMenuModeAndSlot(params: { productId: string; authToken: string }) {
    return callApi(API_ENDPOINTS.CUSTOMIZE_MENU_MODE_AND_SLOT, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify({ productId: params.productId }),
    });
  },

  getMenuSlotAndMaxDays(params: { productId: string; mode: string; type: string; authToken: string }) {
    return callApi(API_ENDPOINTS.MENU_SLOT_AND_MAX_DAYS, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify({
        productId: params.productId,
        subscriptionMode: params.mode,
        subscriptionType: params.type,
      }),
    });
  },

  getPrepaidMenuPreview(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.PREPAID_MENU_PREVIEW, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },

  startMenuSubscription(params: { body: Record<string, any>; authToken: string }) {
    return callApi(API_ENDPOINTS.START_MENU_SUBSCRIPTION, {
      method: 'POST',
      headers: { Authorization: params.authToken },
      body: JSON.stringify(params.body),
    });
  },
};
