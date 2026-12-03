import { BusinessSettings } from '../models';

export const SEED_SETTINGS: BusinessSettings = {
  businessName: 'MomCravings',
  tagline: "Made with Mom's Love ❤️",
  logoUrl: 'images/brand/logo-mark.webp',
  contactNumber: '+91 72108 00016',
  whatsappNumber: '+91 72108 00016',
  email: 'rohit.kasaudhan@cavisson.com',
  address: 'C-139, Cavisson Systems Inc., Sector 63, Noida, Uttar Pradesh 201301',
  lunchFrom: '12:00',
  lunchTo: '14:30',
  lunchCutoff: '10:30',
  dinnerFrom: '19:30',
  dinnerTo: '22:00',
  dinnerCutoff: '17:30',
  deliveryCharge: 30,
  freeDeliveryAbove: 299,
  minimumOrderAmount: 99,
  workingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
  pickupLocationIds: ['pl-sector-63', 'pl-sector-62'],
};
