import { TimeOfDay } from './common.model';

export type Weekday = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  logoUrl: string;
  contactNumber: string;
  whatsappNumber: string;
  email: string;
  address: string;
  lunchFrom: TimeOfDay;
  lunchTo: TimeOfDay;
  lunchCutoff: TimeOfDay;
  dinnerFrom: TimeOfDay;
  dinnerTo: TimeOfDay;
  dinnerCutoff: TimeOfDay;
  deliveryCharge: number;
  freeDeliveryAbove: number;
  minimumOrderAmount: number;
  workingDays: Weekday[];
  pickupLocationIds: string[];
}
