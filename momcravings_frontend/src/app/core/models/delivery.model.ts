export interface DeliveryPerson {
  id: string;
  name: string;
  mobile: string;
  vehicle: string;
  active: boolean;
}

export interface PickupLocation {
  id: string;
  name: string;
  address: string;
  timings: string;
  mapUrl?: string;
}
