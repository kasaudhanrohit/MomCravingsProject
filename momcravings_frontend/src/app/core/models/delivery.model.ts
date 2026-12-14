export interface DeliveryPerson {
  id: string;
  name: string;
  mobile: string;
  vehicle: string;
  active: boolean;
}

export type DeliveryPersonUpsertRequest = Omit<DeliveryPerson, 'id'>;

export interface PickupLocation {
  id: string;
  name: string;
  address: string;
  timings: string;
  mapUrl?: string;
}

export type PickupLocationUpsertRequest = Omit<PickupLocation, 'id'>;
