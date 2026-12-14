import { DeliveryPerson } from '../models';

/** Demo riders for the mock backend. The real API starts with none: add them under Delivery & Pickup. */
export const SEED_DELIVERY_PERSONS: DeliveryPerson[] = [
  { id: 'dp-ramesh', name: 'Ramesh Yadav', mobile: '9811000101', vehicle: 'Scooter', active: true },
  { id: 'dp-sanjay', name: 'Sanjay Kumar', mobile: '9811000102', vehicle: 'Bicycle', active: true },
];
