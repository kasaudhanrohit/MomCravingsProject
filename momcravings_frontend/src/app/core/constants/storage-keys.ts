/** Every localStorage key used by the app (prefixed at runtime by StorageService). */
export const STORAGE_KEYS = {
  seedVersion: 'seed-version',
  session: 'session',
  cart: 'cart',
  cartCoupon: 'cart-coupon',
  users: 'db.users',
  passwords: 'db.passwords',
  settings: 'db.settings',
  categories: 'db.categories',
  foods: 'db.foods',
  menus: 'db.menus',
  orders: 'db.orders',
  payments: 'db.payments',
  plans: 'db.plans',
  subscriptions: 'db.subscriptions',
  coupons: 'db.coupons',
  deliveryPersons: 'db.delivery-persons',
  pickupLocations: 'db.pickup-locations',
  contactMessages: 'db.contact-messages',
} as const;

/** Bump when seed data changes shape so stale demo data in browsers is reset. */
export const SEED_VERSION = 4;

