export const API_BASE_PATHS = {
  USER: '/user',
  // Flutter backend uses "/without_user"
  WITHOUT_USER: '/without_user',
  PROD_SERVICE: '/prodservice',
  DELIVERY_PARTNER: '/deliverypartner',
} as const;

// API Endpoints
export const API_ENDPOINTS = {
  USER: API_BASE_PATHS.USER,
  // Delivery partner
  DELIVERY_PARTNER: `${API_BASE_PATHS.DELIVERY_PARTNER}`,

  // User-scoped (Flutter ParamAPI.USER)
  WALLET_PAY_ONLINE: `${API_BASE_PATHS.USER}/wallet_paybyonline`,
  PROCEED_PHONE_PE: `${API_BASE_PATHS.USER}/wallet_phonepe_proceed_payment`,
  PROCEED_ADD_MONEY: `${API_BASE_PATHS.USER}/wallet/proceed_money_add`,
  WALLET_PAYMENT_FAIL: `${API_BASE_PATHS.USER}/wallet_mobile_payment_fail`,
  WALLET_PAYMENT_SUCCESS: `${API_BASE_PATHS.USER}/wallet_mobile_payment_success`,

  CHECK_APP_UPDATE: `${API_BASE_PATHS.USER}/app_version`,
  APP_VERSION: `${API_BASE_PATHS.USER}/flutter/appversion`,

  PRODCUT_LIST_BASED_ON_CATEGORY: `${API_BASE_PATHS.USER}/prodcut_list_based_on_category`,
  PRODUCT_BASED_ON_CATEGORY: `${API_BASE_PATHS.USER}/product_based_on_category`,
  PRODUCT_BASED_ON_CATEGORY_FILTER: `${API_BASE_PATHS.USER}/product_based_on_category_filter`,
  WISHLIST: `${API_BASE_PATHS.USER}/wishlist`,
  WISHLIST_SAVE_DELETE: `${API_BASE_PATHS.USER}/wishlist/save/delete`,

  // Category APIs
  MAIN_CATEGORY: `${API_BASE_PATHS.USER}/productmaincategory`,
  SUB_CATEGORY: `${API_BASE_PATHS.USER}/productsubcategory`,
  PRODUCT_CATEGORY_LIST: `/productcategory/list`,

  EMAIL_CHANGE: `${API_BASE_PATHS.USER}/user_newemail_otp`,

  // Subscription / Postpaid
  SUB_POSTPAID_PREIVEW: `${API_BASE_PATHS.USER}/subscription/postpaid/add_current_month_subscription_mode_with_slot_preview`,
  ADD_POST_SUBSCRIPTION: `${API_BASE_PATHS.USER}/subscription/postpaid/add_current_month_subscription_mode`,

  // Subscription / Prepaid
  SUB_PREPAID_PREIVEW: `${API_BASE_PATHS.USER}/subscription/prepaid/add_current_month_subscription_mode_with_slot_preview`,
  PREPAID_CURRENT_MONTH_SUBSCRIPTION_FOR_WALLET_PREVIEW: `${API_BASE_PATHS.USER}/subscription/wallet/add_current_month_subscription_mode_with_slot_preview`,
  PREPAID_CURRENT_MONTH_SUBSCRIPTION_WITH_SLOT_WALLET: `${API_BASE_PATHS.USER}/subscription/wallet/add_current_month_subscription_mode`,
  SUB_PREPAID_SLOT_AND_MAX_DAYS: `${API_BASE_PATHS.USER}/subscription/prepaid/delivery_slot_with_maxdays`,
  ADD_PREPAID_SUBSCRIPTION: `${API_BASE_PATHS.USER}/subscription/prepaid/add_current_month_subscription_mode_with_slot`,
  SUB_COUPON_VALIDATION: `${API_BASE_PATHS.USER}/subscription/prepaid/coupon_validation`,
  COUPON_ACTIVE_LIST: `${API_BASE_PATHS.USER}/coupon/active/list`,
  SUB_DELIVERY_SLOT: `${API_BASE_PATHS.USER}/delivery_slot`,
  SUB_MODE_DELIVERY_SLOT: `${API_BASE_PATHS.USER}/sub_mode_and_delivery_slot`,
  MY_SUBSCRIPTION_LIST: `${API_BASE_PATHS.USER}/subscription_list_edit`,
  MY_SUBSCRIPTION_DELIVERY_LIST: `${API_BASE_PATHS.USER}/subscription/delivery_list_edit`,
  BONUS_PRODUCT_REQUEST: `${API_BASE_PATHS.USER}/signup_bonus_provide`,
  UPDATE_POSTPAID_SUBSCRIPTION: `${API_BASE_PATHS.USER}/subscription/postpaid/edit_subscription`,
  UPDATE_PREPAID_SUBSCRIPTION: `${API_BASE_PATHS.USER}/subscription/prepaid/edit_subscription`,
  DELETE_POSTPAID_SUBSCRIPTION: `${API_BASE_PATHS.USER}/subscription/postpaid/postpaid_delete`,
  DELETE_ACCOUNT_VALIDATION: `${API_BASE_PATHS.USER}/delete_account_validation`,
  DELETE_ACCOUNT: `${API_BASE_PATHS.USER}/delete_account`,
  SUBSCRIPTION_HISTORY_TABLE: `${API_BASE_PATHS.USER}/subscription/delivery_list`,
  HISTORY_SUBSCRIPTION_DELIVERY: `${API_BASE_PATHS.USER}/subscription_delivery_history`,
  SUBSCRIPTION_MY_BILLING_MONTH_DETAILS: `${API_BASE_PATHS.USER}/subscription_billing_month`,
  SUBSCRIPTION_MOBILE_PAYMENT_FAIL: `${API_BASE_PATHS.USER}/subscription_mobile_payment_fail`,
  SUBSCRIPTION_MOBILE_PAYMENT_SUCCESS: `${API_BASE_PATHS.USER}/subscription_mobile_payment_success`,
  // Customize Menu Subscription
  CUSTOMIZE_MENU_MODE_AND_SLOT: `${API_BASE_PATHS.USER}/customize_menu_mode_and_slot`,
  MENU_SLOT_AND_MAX_DAYS: `${API_BASE_PATHS.USER}/customize_menu/delivery_slot_with_maxdays`,
  PREPAID_MENU_PREVIEW: `${API_BASE_PATHS.USER}/customize_menu/prepaid/add_current_month_subscription_mode_with_slot_preview`,
  START_MENU_SUBSCRIPTION: `${API_BASE_PATHS.USER}/customize_menu/prepaid/add_current_month_subscription_mode_with_slot`,

  // Orders / History
  ORDER_HISTORY: `${API_BASE_PATHS.USER}/product_order_list`,
  ORDER_HISTORY_DETAILS: `${API_BASE_PATHS.USER}/product_order_detail_list`,
  ORDER_REPEAT: `${API_BASE_PATHS.USER}/order_repeat`,

  LOCATION_ACTIVE_LIST: `${API_BASE_PATHS.USER}/location_active_list`,
  DELIVERY_ADDRESS_DEFAULT_UPDATE: `${API_BASE_PATHS.USER}/delivery_address_default_update`,
  BOTTLE_COLLECT_LIST: `${API_BASE_PATHS.USER}/bottle_collect_list`,
  INSTANT_DELIVERY_TRACKING: `${API_BASE_PATHS.USER}/future/order/list`,
  GET_GEO_LOCATION: `${API_BASE_PATHS.USER}/get_geo_location`,
  WITHOUT_PINCODE: `${API_BASE_PATHS.USER}/user_geo_register_update`,

  // Cart pages
  CART_TYPE: `${API_BASE_PATHS.USER}/product_order_modes`,
  MULTI_CART_PAGE: `${API_BASE_PATHS.USER}/cart_items_list`,
  SINGLE_CART_PAGE: `${API_BASE_PATHS.USER}/single_cart_items_list`,
  INSTA_CART_PAGE: `${API_BASE_PATHS.USER}/insta_cart_items_list`,

  // Add to cart
  ADD_TO_CART_MULTI: `${API_BASE_PATHS.USER}/cart_products_add`,
  ADD_TO_CART_INSTA: `${API_BASE_PATHS.USER}/insta_cart_products_add`,
  ADD_TO_CART_SINGLE: `${API_BASE_PATHS.USER}/single_cart_products_add`,
  CART_PRODUCTS_ADD: `${API_BASE_PATHS.USER}/cart_products_add`,

  // Product history actions
  HISTORY_PRODUCT_PICKUP: `${API_BASE_PATHS.USER}/product_pickup_list`,
  HISTORY_PRODUCT_CANCEL: `${API_BASE_PATHS.USER}/product_cancelled_delivery_history`,
  HISTORY_PRODUCT_BONUS: `${API_BASE_PATHS.USER}/bonusproduct_delivery_history`,
  HISTORY_PRODUCT_ORDER_CANCEL: `${API_BASE_PATHS.USER}/product_delivery_cancel`,
  HISTORY_PRODUCT_RESCHEDULE: `${API_BASE_PATHS.USER}/product_delivery_history_list`,
  HISTORY_PRODUCTS: `${API_BASE_PATHS.USER}/product_undelivered_actions`,
  HISTORY_PRODUCT_LIST: `${API_BASE_PATHS.USER}/product_delivery_list`,

  // Subscription history
  HISTORY_SUBSCRIPTION_PRODUCT_LIST: `${API_BASE_PATHS.USER}/subscription_list_history`,
  HISTORY_SUBSCRIPTION_DELIVERY_LIST: `${API_BASE_PATHS.USER}/subscription/delivery_list_history`,

  // Wallet APIs
  WALLET_HISTORY: `${API_BASE_PATHS.USER}/my_wallet_history`,
  REWARD_HISTORY: `${API_BASE_PATHS.USER}/reward_history`,
  MY_CASH_HISTORY: `${API_BASE_PATHS.USER}/my_cash_history`,
  CONVERT_REWARD_TO_WALLET: `${API_BASE_PATHS.USER}/wallet/reward_points_conversion_new`,
  WALLET_BALANCE: `${API_BASE_PATHS.USER}/mywallet`,

  // Recipe/blog
  MAIN_CATEGORY_VIDEO_BLOG: `${API_BASE_PATHS.USER}/productrecipe/category/active/list`,
  PRODUCT_RECIPE_VIEW_COUNT_UPDATE: `${API_BASE_PATHS.USER}/productrecipe_viewcount_update`,
  PRODUCT_RECIPE_BASED_ON_CATEGORY: `${API_BASE_PATHS.USER}/productrecipe_based_on_category`,

  // Payments history
  MY_ORDERS_WALLET_HISTORY: `${API_BASE_PATHS.USER}/payment_wallet_list`,
  MY_ORDERS_PRODUCT_HISTORY: `${API_BASE_PATHS.USER}/payment_product_list`,
  MY_ORDERS_PRODUCT_DETAILS: `${API_BASE_PATHS.USER}/product_payment_order_list`,
  MY_ORDERS_SUBSCRIPTION_LIST: `${API_BASE_PATHS.USER}/payment_subscription_list`,
  SUBSCRIPTION_DETAILS_PAYMENT_LIST: `${API_BASE_PATHS.USER}/subscription_payment_detailed_list`,

  // Product list APIs (delivery types)
  PRODUCT_LIST_FOR_INSTA_ORDER: `${API_BASE_PATHS.USER}/product_based_on_category_order_date`,
  PRODUCT_LIST_FOR_SINGLE: `${API_BASE_PATHS.USER}/product_based_on_category_order_date`,
  PRODUCT_LIST_FOR_MULTPILE: `${API_BASE_PATHS.USER}/product_based_on_category`,

  // Search / Home
  PRODUCT_SEARCH: `${API_BASE_PATHS.USER}/product_search`,
  HOME_PAGE: `${API_BASE_PATHS.USER}/homepage`,

  // User session / login
  CLEAR_SESSION: `${API_BASE_PATHS.USER}/clear_user_session`,
  GET_SESSION: `${API_BASE_PATHS.USER}/get_user_session`,
  SET_SESSION: `${API_BASE_PATHS.USER}/set_user_session`,
  SESSION_MODE_LIST: `${API_BASE_PATHS.USER}/product_order_mode_list`,

  CART_VALIDATION_SINGLE: `${API_BASE_PATHS.USER}/cart_validation`,
  LOGIN: `${API_BASE_PATHS.USER}/login`,
  CHECK_MOBILE_NUMBER: `${API_BASE_PATHS.USER}/check_mobile_number`,
  USER_OTP_VERIFY: `${API_BASE_PATHS.USER}/user_otp_verify`,
  USER_SET_NEW_PASSWORD: `${API_BASE_PATHS.USER}/user_changepassword`,
  USER_FORGOT_PASSWORD: `${API_BASE_PATHS.USER}/user_forgotpassword`,
  USER_FORGOT_PASSWORD_OTPVALIDATION: `${API_BASE_PATHS.USER}/user_forgotpassword_validateotp`,
  USER_LOCATION: `${API_BASE_PATHS.USER}/user_location`,
  DELIVERY_ADDRESS_LIST: `${API_BASE_PATHS.USER}/delivery_address_list`,
  PINCODE_LIST: `${API_BASE_PATHS.USER}/user_pincode_names`,
  USER_AREA_LIST: `${API_BASE_PATHS.USER}/user_area`,
  ALL_AREA_LIST: `${API_BASE_PATHS.USER}/user_area_list`,
  USER_REGISTER_UPDATE: `${API_BASE_PATHS.USER}/user_register_update`,
  USER_REGISTER: `${API_BASE_PATHS.USER}/user_register`,
  APARTMENT_LIST: `${API_BASE_PATHS.USER}/apartment/active/list`,
  GEO_LOCATION_UPDATE: `${API_BASE_PATHS.USER}/geo_location_update`,

  /** Logged-in user profile (Flutter ProfilePage) */
  USER_PROFILE: `${API_BASE_PATHS.USER}/profile`,
  PROFILE_IMAGE_UPDATE: `${API_BASE_PATHS.USER}/profile/image/update`,
  PROFILE_CHANGE_NAME: `${API_BASE_PATHS.USER}/profile_change_name`,
  USER_CHANGE_EMAIL: `${API_BASE_PATHS.USER}/user_change_email`,
  USER_MOBILE_NUMBER_CHANGE_OTP: `${API_BASE_PATHS.USER}/user_mobile_number_change_otp`,
  USER_CHANGE_MOBILE_NUMBER: `${API_BASE_PATHS.USER}/user_change_mobile_number`,
  PROFILE_CHANGE_PIN: `${API_BASE_PATHS.USER}/profile_change_pin`,
  PROFILE_CHANGE_ADDRESS: `${API_BASE_PATHS.USER}/profile_change_address`,

  // Guest session APIs
  GET_GUEST_SESSION: `${API_BASE_PATHS.WITHOUT_USER}/get_guest_session`,
  SET_GUEST_SESSION: `${API_BASE_PATHS.WITHOUT_USER}/set_guest_session`,
  GUEST_SESSION_MODE_LIST: `${API_BASE_PATHS.WITHOUT_USER}/product_order_mode_list`,
  GUEST_DELIVERY_SLOT: `${API_BASE_PATHS.WITHOUT_USER}/delivery_slot`,
  CLEAR_GUEST_SESSION: `${API_BASE_PATHS.WITHOUT_USER}/clear_guest_session`,

  // Guest product APIs
  GUEST_MAIN_CATEGORY: `${API_BASE_PATHS.WITHOUT_USER}/productmaincategory`,
  GUEST_SUB_CATEGORY: `${API_BASE_PATHS.WITHOUT_USER}/productsubcategory`,
  GUEST_PRODUCT_LIST: `${API_BASE_PATHS.WITHOUT_USER}/product_based_on_category`,
  GUEST_PRODUCT_LIST_FOR_INSTA_ORDER: `${API_BASE_PATHS.WITHOUT_USER}/product_based_on_category_order_date`,
  GUEST_PRODUCT_LIST_FOR_SINGLE: `${API_BASE_PATHS.WITHOUT_USER}/product_based_on_category_order_date`,
  GUEST_PRODUCT_LIST_FOR_MULTPILE: `${API_BASE_PATHS.WITHOUT_USER}/product_based_on_category`,

  // Guest cart APIs
  GUEST_ADD_TO_CART_MULTI: `${API_BASE_PATHS.PROD_SERVICE}/multicart_temp_products_add`,
  GUEST_ADD_TO_CART_INSTA: `${API_BASE_PATHS.PROD_SERVICE}/insta_cart_temp_products_add`,
  GUEST_ADD_TO_CART_SINGLE: `${API_BASE_PATHS.PROD_SERVICE}/singlecart_temp_products_add`,
  GUEST_CART_TYPE: `${API_BASE_PATHS.PROD_SERVICE}/product_order_modes`,
  GUEST_MULTI_CART_PAGE: `${API_BASE_PATHS.PROD_SERVICE}/cart_items_temp_list`,
  GUEST_SINGLE_CART_PAGE: `${API_BASE_PATHS.PROD_SERVICE}/single_cart_items_temp_list`,
  GUEST_INSTA_CART_PAGE: `${API_BASE_PATHS.PROD_SERVICE}/insta_cart_items_temp_list`,

  CART_DELETE: `${API_BASE_PATHS.USER}/cart_delete`,
  GUEST_CART_DELETE: `${API_BASE_PATHS.PROD_SERVICE}/cart_delete`,
  MULTI_CART_PRODUCTS_CLEAR: `${API_BASE_PATHS.USER}/cart_products_clear`,
  INSTA_CART_PRODUCTS_CLEAR: `${API_BASE_PATHS.USER}/insta_cart_products_clear`,
  GUEST_MULTI_CART_PRODUCTS_CLEAR: `${API_BASE_PATHS.PROD_SERVICE}/multi_cart_temp_products_clear`,
  GUEST_INSTA_CART_PRODUCTS_CLEAR: `${API_BASE_PATHS.PROD_SERVICE}/insta_cart_temp_products_clear`,
  GUEST_COUPON_ACTIVE_LIST: `${API_BASE_PATHS.PROD_SERVICE}/coupon/active/list`,
  SINGLE_PRODUCT_COUPON_VALIDATION: `${API_BASE_PATHS.USER}/single_product_coupon_validation`,
  PRODUCT_COUPON_VALIDATION: `${API_BASE_PATHS.USER}/product_coupon_validation`,
  INSTA_PRODUCT_COUPON_VALIDATION: `${API_BASE_PATHS.USER}/insta_product_coupon_validation`,
  SINGLE_PRODUCT_COUPON_REMOVE: `${API_BASE_PATHS.USER}/single_product_coupon_remove`,
  PRODUCT_COUPON_REMOVE: `${API_BASE_PATHS.USER}/product_coupon_remove`,
  INSTA_PRODUCT_COUPON_REMOVE: `${API_BASE_PATHS.USER}/insta_product_coupon_remove`,
  SET_LOCATION_SESSION: `${API_BASE_PATHS.USER}/set_location_session`,
  SINGLE_PRODUCT_PAYMENT_PREVIEW: `${API_BASE_PATHS.USER}/single_product_payment_preview`,
  PRODUCT_PAYMENT_PREVIEW: `${API_BASE_PATHS.USER}/product_payment_preview`,
  INSTA_PRODUCT_PAYMENT_PREVIEW: `${API_BASE_PATHS.USER}/insta_product_payment_preview`,
  PRODUCT_SINGLE_PAY_BY_COD: `${API_BASE_PATHS.USER}/product_single_paybycod`,
  PRODUCT_PAY_BY_COD: `${API_BASE_PATHS.USER}/product_paybycod`,
  PRODUCT_INSTA_PAY_BY_COD: `${API_BASE_PATHS.USER}/product_insta_paybycod`,
  PRODUCT_SINGLE_PAY_BY_WALLET: `${API_BASE_PATHS.USER}/product_single_paybywallet`,
  PRODUCT_PAY_BY_WALLET: `${API_BASE_PATHS.USER}/product_paybywallet`,
  PRODUCT_INSTA_PAY_BY_WALLET: `${API_BASE_PATHS.USER}/product_insta_paybywallet`,
  SINGLE_PRODUCT_PROCEED_PAYMENT: `${API_BASE_PATHS.USER}/single_product_proceed_payment`,
  PRODUCT_PROCEED_PAYMENT: `${API_BASE_PATHS.USER}/product_proceed_payment`,
  INSTA_PRODUCT_PROCEED_PAYMENT: `${API_BASE_PATHS.USER}/insta_product_proceed_payment`,
  SINGLE_PRODUCT_PHONEPE_PROCEED_PAYMENT: `${API_BASE_PATHS.USER}/single_product_phonepe_proceed_payment`,
  PRODUCT_PHONEPE_PROCEED_PAYMENT: `${API_BASE_PATHS.USER}/product_phonepe_proceed_payment`,
  INSTA_PRODUCT_PHONEPE_PROCEED_PAYMENT: `${API_BASE_PATHS.USER}/insta_product_phonepe_proceed_payment`,
  SINGLE_PRODUCT_PAY_BY_ONLINE: `${API_BASE_PATHS.USER}/single_product_paybyonline`,
  PRODUCT_PAY_BY_ONLINE: `${API_BASE_PATHS.USER}/product_paybyonline`,
  INSTA_PRODUCT_PAY_BY_ONLINE: `${API_BASE_PATHS.USER}/insta_product_paybyonline`,
  PRODUCT_MOBILE_PAYMENT_SUCCESS: `${API_BASE_PATHS.USER}/product_mobile_payment_success`,
  PRODUCT_MOBILE_PAYMENT_FAIL: `${API_BASE_PATHS.USER}/product_mobile_payment_fail`,
  PRESCRIPTION_IMAGE_ADD: `${API_BASE_PATHS.USER}/prescription_image_add`,

  // Guest Cart Payment Endpoints
  GUEST_PRODUCT_PAYMENT_PREVIEW: `${API_BASE_PATHS.PROD_SERVICE}/product_payment_preview`,
  GUEST_SINGLE_PRODUCT_PAYMENT_PREVIEW: `${API_BASE_PATHS.PROD_SERVICE}/single_product_payment_preview`,
  GUEST_INSTA_PRODUCT_PAYMENT_PREVIEW: `${API_BASE_PATHS.PROD_SERVICE}/insta_product_payment_preview`,
  GUEST_PRODUCT_PAY_BY_COD: `${API_BASE_PATHS.PROD_SERVICE}/product_paybycod`,
  GUEST_SINGLE_PRODUCT_PAY_BY_COD: `${API_BASE_PATHS.PROD_SERVICE}/product_single_paybycod`,
  GUEST_INSTA_PRODUCT_PAY_BY_COD: `${API_BASE_PATHS.PROD_SERVICE}/product_insta_paybycod`,
  GUEST_PRODUCT_PAY_BY_WALLET: `${API_BASE_PATHS.PROD_SERVICE}/product_paybywallet`,
  GUEST_SINGLE_PRODUCT_PAY_BY_WALLET: `${API_BASE_PATHS.PROD_SERVICE}/product_single_paybywallet`,
  GUEST_INSTA_PRODUCT_PAY_BY_WALLET: `${API_BASE_PATHS.PROD_SERVICE}/product_insta_paybywallet`,
  GUEST_PRODUCT_PROCEED_PAYMENT: `${API_BASE_PATHS.PROD_SERVICE}/product_proceed_payment`,
  GUEST_SINGLE_PRODUCT_PROCEED_PAYMENT: `${API_BASE_PATHS.PROD_SERVICE}/single_product_proceed_payment`,
  GUEST_INSTA_PRODUCT_PROCEED_PAYMENT: `${API_BASE_PATHS.PROD_SERVICE}/insta_product_proceed_payment`,
  GUEST_PRODUCT_PHONEPE_PROCEED_PAYMENT: `${API_BASE_PATHS.PROD_SERVICE}/product_phonepe_proceed_payment`,
  GUEST_SINGLE_PRODUCT_PHONEPE_PROCEED_PAYMENT: `${API_BASE_PATHS.PROD_SERVICE}/single_product_phonepe_proceed_payment`,
  GUEST_INSTA_PRODUCT_PHONEPE_PROCEED_PAYMENT: `${API_BASE_PATHS.PROD_SERVICE}/insta_product_phonepe_proceed_payment`,
  GUEST_PRODUCT_PAY_BY_ONLINE: `${API_BASE_PATHS.PROD_SERVICE}/product_paybyonline`,
  GUEST_SINGLE_PRODUCT_PAY_BY_ONLINE: `${API_BASE_PATHS.PROD_SERVICE}/single_product_paybyonline`,
  GUEST_INSTA_PRODUCT_PAY_BY_ONLINE: `${API_BASE_PATHS.PROD_SERVICE}/insta_product_paybyonline`,

  // Home without login
  WITHOUT_HOME_PAGE: `${API_BASE_PATHS.WITHOUT_USER}/homepage`,

  // Billing / unpaid
  SUBSCRIPTION_BILLING_MONTH_LIST: `${API_BASE_PATHS.USER}/subscription_billing_month_list`,
  PAYMENT_UNPAID: `${API_BASE_PATHS.USER}/subscription/unpaid_subscription_bills`,
  SUBSCRIPTION_BILLING_MONTH_DETAILS: `${API_BASE_PATHS.USER}/subscription/delivery_list`,

  // Single day delivery (uses same product list endpoints but listed explicitly in Flutter)
  SINGLE_DAY_DELIVERY_PRODUCTS: `${API_BASE_PATHS.USER}/product_based_on_category_order_date`,
  GUEST_SINGLE_DAY_DELIVERY_PRODUCTS: `${API_BASE_PATHS.WITHOUT_USER}/product_based_on_category_order_date`,
  SINGLE_CART_PRODUCTS_CLEAR: `${API_BASE_PATHS.USER}/single_cart_products_clear`,
  GUEST_SINGLE_CART_PRODUCTS_CLEAR: `${API_BASE_PATHS.PROD_SERVICE}/single_cart_temp_products_clear`,
  SINGLE_CART_PRODUCTS_UPDATE: `${API_BASE_PATHS.USER}/single_cart_products_update`,
  GUEST_SINGLE_CART_PRODUCTS_UPDATE: `${API_BASE_PATHS.WITHOUT_USER}/single_cart_products_update`,

  // Logout (existing in app)
  LOGOUT: `${API_BASE_PATHS.USER}/logout`,

  // Complaints APIs
  COMPLAINTS_MAIN_CATEGORY: `${API_BASE_PATHS.USER}/complaints/maincategory/active/list`,
  COMPLAINTS_COUNT: `${API_BASE_PATHS.USER}/complaints_count`,
  COMPLAINTS_BASED_ON_CATEGORY: `${API_BASE_PATHS.USER}/complaints_based_on_category`,
};

// Session Storage Keys
export const SESSION_KEYS = {
  USER_TOKEN: '@user_token',
  USER_DATA: '@user_data',
  APP_VERSION: '@app_version',
  IS_LOGGED_IN: '@is_logged_in',
  IS_GUEST: '@is_guest',
  
};
