import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_PICKUP_LOCATIONS } from '../../data/pickup-locations.data';
import { SEED_SETTINGS } from '../../data/settings.data';
import { BusinessSettings, PickupLocation } from '../../models';
import { StorageService } from '../../services/storage.service';
import { SettingsApi } from '../settings.api';
import { MockCollection, MockDocument, apiError, mockCall } from './mock-backend';

@Injectable()
export class MockSettingsApi extends SettingsApi {
  private readonly storage = inject(StorageService);
  private readonly doc = new MockDocument<BusinessSettings>(this.storage, STORAGE_KEYS.settings, () => SEED_SETTINGS);
  private readonly locations = new MockCollection<PickupLocation>(this.storage, STORAGE_KEYS.pickupLocations, () => SEED_PICKUP_LOCATIONS);

  get(): Observable<BusinessSettings> {
    return mockCall(() => this.doc.read());
  }

  update(settings: BusinessSettings): Observable<BusinessSettings> {
    return mockCall(() => {
      if (settings.pickupLocationIds.some((id) => !this.locations.find(id))) {
        throw apiError(400, 'Unknown pickup point.', 'Validation failed', { pickupLocationIds: 'Unknown pickup point' });
      }
      return this.doc.write({ ...settings, pickupLocationIds: [...new Set(settings.pickupLocationIds)] });
    });
  }

  pickupLocations(): Observable<PickupLocation[]> {
    return mockCall(() =>
      this.doc
        .read()
        .pickupLocationIds.map((id) => this.locations.find(id))
        .filter((l): l is PickupLocation => !!l),
    );
  }
}
