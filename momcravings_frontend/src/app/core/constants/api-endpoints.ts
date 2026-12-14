/**
 * REST endpoint paths relative to environment.apiBaseUrl.
 * Used by the HTTP service implementations; the contract is documented in docs/API_CONTRACT.md.
 */
export const API = {
  auth: {
    login: '/auth/login',
    registerRequestOtp: '/auth/register/request-otp',
    registerVerifyOtp: '/auth/register/verify-otp',
    forgotPassword: '/auth/forgot-password',
    me: '/auth/me',
    logout: '/auth/logout',
  },
  users: {
    profile: '/users/me',
    password: '/users/me/password',
    addresses: '/users/me/addresses',
  },
  settings: '/settings',
  pickupLocations: '/settings/pickup-locations',
  categories: '/categories',
  foods: '/foods',
  menus: '/menus',
  orders: '/orders',
  myOrders: '/orders/my',
  payments: '/payments',
  plans: '/subscription-plans',
  subscriptions: '/subscriptions',
  mySubscriptions: '/subscriptions/my',
  coupons: '/coupons',
  customers: '/admin/customers',
  deliveryPersons: '/admin/delivery-persons',
  adminPickupLocations: '/admin/pickup-locations',
  adminPastMenus: '/admin/menus/past',
  contact: '/contact-messages',
} as const;
