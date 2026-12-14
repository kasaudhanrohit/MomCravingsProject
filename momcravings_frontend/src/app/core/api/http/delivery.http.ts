import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { DeliveryPerson, DeliveryPersonUpsertRequest, PickupLocation, PickupLocationUpsertRequest } from '../../models';
import { DeliveryApi } from '../delivery.api';

@Injectable()
export class HttpDeliveryApi extends DeliveryApi {
  private readonly http = inject(HttpClient);
  private readonly personsUrl = environment.apiBaseUrl + API.deliveryPersons;
  private readonly pickupUrl = environment.apiBaseUrl + API.adminPickupLocations;

  listPersons(): Observable<DeliveryPerson[]> {
    return this.http.get<DeliveryPerson[]>(this.personsUrl);
  }

  createPerson(request: DeliveryPersonUpsertRequest): Observable<DeliveryPerson> {
    return this.http.post<DeliveryPerson>(this.personsUrl, request);
  }

  updatePerson(id: string, request: DeliveryPersonUpsertRequest): Observable<DeliveryPerson> {
    return this.http.put<DeliveryPerson>(`${this.personsUrl}/${encodeURIComponent(id)}`, request);
  }

  deletePerson(id: string): Observable<void> {
    return this.http.delete<void>(`${this.personsUrl}/${encodeURIComponent(id)}`);
  }

  listPickupLocations(): Observable<PickupLocation[]> {
    return this.http.get<PickupLocation[]>(this.pickupUrl);
  }

  createPickupLocation(request: PickupLocationUpsertRequest): Observable<PickupLocation> {
    return this.http.post<PickupLocation>(this.pickupUrl, request);
  }

  updatePickupLocation(id: string, request: PickupLocationUpsertRequest): Observable<PickupLocation> {
    return this.http.put<PickupLocation>(`${this.pickupUrl}/${encodeURIComponent(id)}`, request);
  }

  deletePickupLocation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.pickupUrl}/${encodeURIComponent(id)}`);
  }
}
