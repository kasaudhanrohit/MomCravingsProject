export interface NavLink {
  label: string;
  path: string;
  icon: string;
  fragment?: string;
  exact?: boolean;
}

export const CUSTOMER_NAV: NavLink[] = [
  { label: 'Home', path: '/', icon: 'bi-house', exact: true },
  { label: 'Menu', path: '/menu', icon: 'bi-journal-text' },
  { label: 'Lunch', path: '/lunch', icon: 'bi-sun' },
  { label: 'Dinner', path: '/dinner', icon: 'bi-moon-stars' },
  { label: 'Subscription', path: '/subscriptions', icon: 'bi-calendar2-check' },
  { label: 'About Us', path: '/about', icon: 'bi-heart' },
  { label: 'Contact', path: '/contact', icon: 'bi-telephone' },
];

export const ACCOUNT_NAV: NavLink[] = [
  { label: 'My Orders', path: '/my-orders', icon: 'bi-bag-check' },
  { label: 'My Subscriptions', path: '/my-subscriptions', icon: 'bi-calendar2-week' },
  { label: 'Profile', path: '/profile', icon: 'bi-person' },
];

export interface AdminNavGroup {
  title: string;
  links: NavLink[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    title: 'Overview',
    links: [
      { label: 'Dashboard', path: '/admin/dashboard', icon: 'bi-speedometer2' },
      { label: 'Reports', path: '/admin/reports', icon: 'bi-graph-up-arrow' },
    ],
  },
  {
    title: 'Catalogue',
    links: [
      { label: 'Foods', path: '/admin/foods', icon: 'bi-egg-fried' },
      { label: 'Categories', path: '/admin/categories', icon: 'bi-tags' },
      { label: 'Daily Menus', path: '/admin/menus', icon: 'bi-calendar3' },
      { label: 'Coupons', path: '/admin/coupons', icon: 'bi-ticket-perforated' },
    ],
  },
  {
    title: 'Operations',
    links: [
      { label: 'Orders', path: '/admin/orders', icon: 'bi-receipt' },
      { label: 'Delivery & Pickup', path: '/admin/delivery', icon: 'bi-truck' },
      { label: 'Subscriptions', path: '/admin/subscriptions', icon: 'bi-calendar2-check' },
      { label: 'Payments', path: '/admin/payments', icon: 'bi-credit-card' },
      { label: 'Customers', path: '/admin/customers', icon: 'bi-people' },
      { label: 'Enquiries', path: '/admin/enquiries', icon: 'bi-envelope' },
    ],
  },
  {
    title: 'System',
    links: [{ label: 'Settings', path: '/admin/settings', icon: 'bi-gear' }],
  },
];
