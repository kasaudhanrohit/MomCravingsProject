import { PickupLocation } from '../models';

/** Same rows as the API's V3__orders.sql. Ids are referenced by BusinessSettings.pickupLocationIds. */
export const SEED_PICKUP_LOCATIONS: PickupLocation[] = [
  {
    id: 'pl-sector-63',
    name: 'MomCravings Kitchen, Sector 63',
    address: 'C-139, Sector 63, Noida, Uttar Pradesh 201301',
    timings: 'Lunch 12:00 – 14:30 · Dinner 19:30 – 22:00',
  },
  {
    id: 'pl-sector-62',
    name: 'Sector 62 Pickup Point',
    address: 'Near Fortis Hospital gate, Sector 62, Noida, Uttar Pradesh 201309',
    timings: 'Lunch 12:30 – 14:30 · Dinner 20:00 – 22:00',
  },
];
