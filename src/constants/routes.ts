export const ROUTES = {
  INDEX: '/',
  STARTUP: '/startup',
  LOGIN: '/login',
  HOME: '/home',
  URL_CONFIG: '/urlConfig',
  PRODUCT_LIST: '/productList',
  CART: '/cart',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
