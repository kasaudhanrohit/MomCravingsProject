import { Observable } from 'rxjs';
import { DeliveryPerson, DeliveryPersonUpsertRequest, PickupLocation, PickupLocationUpsertRequest } from '../models';

/** Admin: riders and pickup points. Which pickup points customers see is set in the business settings. */
export abstract class DeliveryApi {
  /** By name. */
  abstract listPersons(): Observable<DeliveryPerson[]>;
  /** 409 with errors.mobile when the mobile number is already used by another rider. */
  abstract createPerson(request: DeliveryPersonUpsertRequest): Observable<DeliveryPerson>;
  abstract updatePerson(id: string, request: DeliveryPersonUpsertRequest): Observable<DeliveryPerson>;
  /** 409 while the rider has orders that aren't delivered or cancelled. */
  abstract deletePerson(id: string): Observable<void>;

  /** Every pickup point, offered or not, by name. */
  abstract listPickupLocations(): Observable<PickupLocation[]>;
  abstract createPickupLocation(request: PickupLocationUpsertRequest): Observable<PickupLocation>;
  abstract updatePickupLocation(id: string, request: PickupLocationUpsertRequest): Observable<PickupLocation>;
  /** 409 once orders have used it; deleting also removes it from the settings. */
  abstract deletePickupLocation(id: string): Observable<void>;
}
