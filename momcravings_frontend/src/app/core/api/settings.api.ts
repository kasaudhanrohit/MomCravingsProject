import { Observable } from 'rxjs';
import { BusinessSettings, PickupLocation } from '../models';

export abstract class SettingsApi {
  abstract get(): Observable<BusinessSettings>;
  abstract update(settings: BusinessSettings): Observable<BusinessSettings>;
  /** Pickup points offered at checkout, in the order the settings list them. */
  abstract pickupLocations(): Observable<PickupLocation[]>;
}
