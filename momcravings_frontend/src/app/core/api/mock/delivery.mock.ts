import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_DELIVERY_PERSONS } from '../../data/delivery-persons.data';
import { SEED_PICKUP_LOCATIONS } from '../../data/pickup-locations.data';
import { SEED_SETTINGS } from '../../data/settings.data';
import {
  BusinessSettings,
  DeliveryPerson,
  DeliveryPersonUpsertRequest,
  Order,
  PickupLocation,
  PickupLocationUpsertRequest,
} from '../../models';
import { StorageService } from '../../services/storage.service';
import { isOrderFinished, newId } from '../../utils';
import { DeliveryApi } from '../delivery.api';
import { MockCollection, MockDocument, apiError, mockCall } from './mock-backend';

/** Same checks and messages as the API's DeliveryPersonController and PickupLocationController. */
@Injectable()
export class MockDeliveryApi extends DeliveryApi {
  private readonly storage = inject(StorageService);
  private readonly persons = new MockCollection<DeliveryPerson>(this.storage, STORAGE_KEYS.deliveryPersons, () => SEED_DELIVERY_PERSONS);
  private readonly locations = new MockCollection<PickupLocation>(this.storage, STORAGE_KEYS.pickupLocations, () => SEED_PICKUP_LOCATIONS);
  private readonly settings = new MockDocument<BusinessSettings>(this.storage, STORAGE_KEYS.settings, () => SEED_SETTINGS);

  listPersons(): Observable<DeliveryPerson[]> {
    return mockCall(() => [...this.persons.all()].sort((a, b) => a.name.localeCompare(b.name)));
  }

  createPerson(request: DeliveryPersonUpsertRequest): Observable<DeliveryPerson> {
    return mockCall(() => {
      this.requireFreeMobile(request.mobile, null);
      return this.persons.insert({ ...clean(request), id: newId('dp-') });
    });
  }

  updatePerson(id: string, request: DeliveryPersonUpsertRequest): Observable<DeliveryPerson> {
    return mockCall(() => {
      this.persons.get(id, 'Delivery person');
      this.requireFreeMobile(request.mobile, id);
      return this.persons.update(id, clean(request));
    });
  }

  deletePerson(id: string): Observable<void> {
    return mockCall(() => {
      this.persons.get(id, 'Delivery person');
      const open = this.orders().filter((o) => o.deliveryPersonId === id && !isOrderFinished(o.status)).length;
      if (open) {
        throw apiError(409, `This rider has ${open} open order(s). Assign them to someone else first, or mark the rider inactive.`, 'Delivery person busy');
      }
      this.persons.remove(id);
    });
  }

  listPickupLocations(): Observable<PickupLocation[]> {
    return mockCall(() => [...this.locations.all()].sort((a, b) => a.name.localeCompare(b.name)));
  }

  createPickupLocation(request: PickupLocationUpsertRequest): Observable<PickupLocation> {
    return mockCall(() => this.locations.insert({ ...cleanLocation(request), id: newId('pl-') }));
  }

  updatePickupLocation(id: string, request: PickupLocationUpsertRequest): Observable<PickupLocation> {
    return mockCall(() => {
      this.locations.get(id, 'Pickup point');
      return this.locations.update(id, cleanLocation(request));
    });
  }

  deletePickupLocation(id: string): Observable<void> {
    return mockCall(() => {
      this.locations.get(id, 'Pickup point');
      const used = this.orders().filter((o) => o.pickupLocationId === id).length;
      if (used) {
        throw apiError(409, `This pickup point has ${used} order(s). Untick it under Business settings to stop offering it instead.`, 'Pickup point in use');
      }
      this.settings.write({ pickupLocationIds: this.settings.read().pickupLocationIds.filter((p) => p !== id) });
      this.locations.remove(id);
    });
  }

  private requireFreeMobile(mobile: string, ignoreId: string | null): void {
    if (this.persons.all().some((p) => p.mobile === mobile && p.id !== ignoreId)) {
      throw apiError(409, 'A rider with this mobile number already exists.', 'Duplicate rider', { mobile: 'Already exists' });
    }
  }

  private orders(): Order[] {
    return this.storage.get<Order[]>(STORAGE_KEYS.orders) ?? [];
  }
}

function clean(r: DeliveryPersonUpsertRequest): DeliveryPersonUpsertRequest {
  return { name: r.name.trim(), mobile: r.mobile, vehicle: r.vehicle?.trim() ?? '', active: r.active };
}

function cleanLocation(r: PickupLocationUpsertRequest): PickupLocationUpsertRequest {
  return { name: r.name.trim(), address: r.address.trim(), timings: r.timings.trim(), mapUrl: r.mapUrl?.trim() || undefined };
}
