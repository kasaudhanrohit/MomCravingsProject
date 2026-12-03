import { User } from '../models';

/** Demo accounts. Credentials are listed in README.md. */
export const SEED_USERS: User[] = [
  {
    id: 'u-admin',
    fullName: 'Sunita Sharma',
    email: 'admin@momcravings.in',
    mobile: '9876500001',
    role: 'ADMIN',
    status: 'ACTIVE',
    addresses: [],
    createdAt: '2025-06-01T09:00:00.000Z',
  },
  {
    id: 'u-priya',
    fullName: 'Priya Mehta',
    email: 'priya@example.com',
    mobile: '9876543210',
    role: 'CUSTOMER',
    status: 'ACTIVE',
    addresses: [
      {
        id: 'a-priya-home',
        label: 'Home',
        line1: 'Flat 302, Shanti Apartments',
        line2: 'Sector 50',
        city: 'Noida',
        state: 'Uttar Pradesh',
        pincode: '201301',
        landmark: 'Near Sector 50 Metro Station',
        isDefault: true,
      },
      {
        id: 'a-priya-office',
        label: 'Office',
        line1: '5th Floor, Tech Park Tower B',
        line2: 'Sector 62',
        city: 'Noida',
        state: 'Uttar Pradesh',
        pincode: '201309',
        isDefault: false,
      },
    ],
    createdAt: '2026-01-14T10:20:00.000Z',
  },
  {
    id: 'u-rahul',
    fullName: 'Rahul Verma',
    email: 'rahul@example.com',
    mobile: '9822012345',
    role: 'CUSTOMER',
    status: 'ACTIVE',
    addresses: [
      {
        id: 'a-rahul-home',
        label: 'PG',
        line1: 'Room 12, Sai Krupa PG',
        line2: 'Sector 15',
        city: 'Noida',
        state: 'Uttar Pradesh',
        pincode: '201301',
        isDefault: true,
      },
    ],
    createdAt: '2026-03-02T08:45:00.000Z',
  },
];

/**
 * DEMO ONLY: plaintext passwords for the mock auth backend. A real backend stores
 * salted hashes (e.g. BCrypt) and never exposes them to the browser.
 */
export const SEED_PASSWORDS: Record<string, string> = {
  'admin@momcravings.in': 'Admin@123',
  'priya@example.com': 'Customer@123',
  'rahul@example.com': 'Customer@123',
};
