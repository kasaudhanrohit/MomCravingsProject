import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { BusinessSettings, PickupLocation } from '../../models';
import { SettingsApi } from '../settings.api';

@Injectable()
export class HttpSettingsApi extends SettingsApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.settings;

  get(): Observable<BusinessSettings> {
    return this.http.get<BusinessSettings>(this.url);
  }

  update(settings: BusinessSettings): Observable<BusinessSettings> {
    return this.http.put<BusinessSettings>(this.url, settings);
  }

  pickupLocations(): Observable<PickupLocation[]> {
    return this.http.get<PickupLocation[]>(environment.apiBaseUrl + API.pickupLocations);
  }
}
